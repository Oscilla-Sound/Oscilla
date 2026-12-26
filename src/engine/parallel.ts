/**
 * renderScore on several CPU cores (Node worker threads: macOS, Windows, Linux) with a cache of rendered notes. The
 * voices are made in any order and mixed in the score's order, so the sound is the same, bit for bit, as renderScore's.
 *
 * OSCILLA_WORKERS sets the number of threads (0 = none); see voiceCache.ts for the cache's settings.
 */
import { availableParallelism, totalmem } from "node:os";
import { Worker } from "node:worker_threads";
import type { Score } from "../schema.js";
import type { RenderAudit } from "./audit.js";
import { INSTRUMENTS } from "./instruments/index.js";
import { type RenderPlan, type RenderResult, type VoiceJob, type VoiceResult, planScore, playVoice, styleGain } from "./renderer.js";
import { ENGINE_ID, cacheDir, jobKey, readGain, readVoice, storeBudget, trimCache, worthStoring, writeGain, writeVoice } from "./voiceCache.js";
import type { Reply, Task } from "./voiceWorker.js";
import { SAMPLE_RATE } from "./wav.js";

export interface ParallelOptions {
  sampleRate?: number;
  onProgress?: (fraction: number) => void;
  audit?: RenderAudit;
  /** threads (default: the machine's cores less two, at most 8, fewer with little memory); 0 = render here */
  workers?: number;
  /** keep rendered notes on disk and reuse them (default true) */
  cache?: boolean;
}

/** small jobs are done before threads have started: render this long here first */
const INLINE_MS = 250;
/** voices waiting for their turn in the mix: at most this many bytes, and this many notes ahead */
const AHEAD_BYTES = 384e6;
const AHEAD_JOBS = 256;
/** dynamics sent with a note reach this far past its end, seconds (a voice that reads further is rendered again) */
const CURVE_TAIL = 2;
/** instruments whose notes ring on much longer */
const LONG_TAIL: Partial<Record<VoiceJob["instrument"], number>> = { bell: 16, xylophone: 8 };
/** threads wait this long for the next render (an MCP server renders again and again), then stop */
const IDLE_MS = 30e3;

function defaultWorkers(): number {
  const env = process.env.OSCILLA_WORKERS;
  if (env?.trim() && Number.isFinite(Number(env))) return Math.max(0, Math.min(availableParallelism(), Math.floor(Number(env))));
  // one for the mix and one for the person at the computer; about 1 GB of memory per thread is ample
  return Math.max(0, Math.min(8, availableParallelism() - 2, Math.floor(totalmem() / 2 ** 30) - 1));
}

// ---------------------------------------------------------------------------
// threads, shared by the renders of this process
// ---------------------------------------------------------------------------

interface Thread {
  worker: Worker;
  /** the task it is on */
  id?: number;
  /** started and running the same code as this process */
  ready: boolean;
  /** what it has rendered: a voice calibrates itself on its first note per instrument and register */
  knows: Set<string>;
}
let threads: Thread[] = [];
let idle: NodeJS.Timeout | undefined;
let nextId = 1;
const waiting = new Map<number, (r: Reply | null) => void>();
let onFree: Set<() => void> = new Set();

function drop(t: Thread) {
  if (!threads.includes(t)) return;
  threads = threads.filter((x) => x !== t);
  const done = t.id !== undefined ? waiting.get(t.id) : undefined;
  if (t.id !== undefined) waiting.delete(t.id);
  void t.worker.terminate();
  done?.(null); // its note is rendered here instead
  for (const f of [...onFree]) f();
}

function startThreads(n: number) {
  clearTimeout(idle);
  while (threads.length < n) {
    let worker: Worker;
    try {
      worker = new Worker(new URL("./voiceWorker.js", import.meta.url), { execArgv: process.execArgv.filter((a) => !a.startsWith("--input-type")) });
    } catch {
      return;
    }
    const t: Thread = { worker, ready: false, knows: new Set() };
    threads.push(t);
    worker.on("message", (r: Reply) => {
      if ("engine" in r) {
        // the files changed under a running server: that thread would play another engine
        if (r.engine !== ENGINE_ID) return drop(t);
        t.ready = true;
      } else {
        t.id = undefined;
        const done = waiting.get(r.id);
        waiting.delete(r.id);
        done?.(r);
      }
      for (const f of [...onFree]) f();
    });
    worker.on("error", () => drop(t));
    worker.on("exit", () => drop(t));
  }
  for (const t of threads) t.worker.ref();
}

function restThreads() {
  if (onFree.size) return;
  for (const t of threads) t.worker.unref(); // they don't keep the program running
  clearTimeout(idle);
  idle = setTimeout(() => {
    for (const t of [...threads]) drop(t);
  }, IDLE_MS);
  idle.unref();
}

const breathe = () => new Promise<void>((r) => setImmediate(r));

// ---------------------------------------------------------------------------

/** renderScore on several cores, reusing the notes that did not change since an earlier render. */
export async function renderScoreAsync(score: Score, opts: ParallelOptions = {}): Promise<RenderResult> {
  const sr = opts.sampleRate ?? SAMPLE_RATE;
  score = structuredClone(score); // the caller may change it while the notes render
  const plan = planScore(score, sr, opts.audit);
  await renderVoices(plan, sr, opts, {
    order: plan.notes.map((_, i) => i),
    take: (i, voices) => plan.mix(i, voices),
  });
  const out = plan.finish();
  opts.onProgress?.(1);
  return out;
}

/** Render every voice of a plan and hand the notes over in the given order. */
export async function renderVoices(
  plan: RenderPlan,
  sr: number,
  opts: Pick<ParallelOptions, "workers" | "cache" | "onProgress">,
  to: { order: number[]; take: (note: number, voices: VoiceResult[]) => void; signal?: AbortSignal },
): Promise<void> {
  const count = ENGINE_ID ? (opts.workers ?? defaultWorkers()) : 0;
  const dir = opts.cache === false ? null : cacheDir();

  // ---- tasks: every voice in mix order, after the loudness match of each instrument and style ----
  interface Item {
    kind: string;
    job?: VoiceJob;
    key?: string;
    gain?: { instrument: VoiceJob["instrument"]; style: VoiceJob["style"]; sr: number };
    state: "todo" | "busy" | "done";
    result?: VoiceResult;
    value?: number;
    bytes: number;
  }
  const items: Item[] = [];
  /** what is handed over together: a note's voices, or a loudness match */
  const steps: { end: number; run: (own: Item[]) => void }[] = [];
  const window = (j: VoiceJob): VoiceJob => {
    const n = j.phrase ? Math.max(j.dur, ...j.phrase.map((s) => s.t)) : j.dur;
    const len = Math.ceil((n + (LONG_TAIL[j.instrument] ?? CURVE_TAIL)) * sr);
    if (!j.curve) return j;
    // always a copy: the array sent to a thread must not carry the whole track
    return { ...j, curve: j.curve.slice(0, len), curveEnds: j.curve.length <= len };
  };
  const matched = new Set<string>();
  for (const i of to.order) {
    const { jobs } = plan.notes[i];
    if (!jobs.length) {
      steps.push({ end: items.length, run: () => to.take(i, []) });
      continue;
    }
    // an instrument's loudness match comes right before its first note
    const { instrument, style } = jobs[0];
    const kind = `${instrument}|${style}`;
    if (!matched.has(kind)) {
      matched.add(kind);
      items.push({ kind, gain: { instrument, style, sr }, state: "todo", bytes: 0 });
      steps.push({ end: items.length, run: ([x]) => plan.setGain(instrument, style, x.value!) });
    }
    for (const job of jobs) items.push({ kind: `${job.instrument}|${job.style}|${Math.round(job.midi / 3)}`, job, state: "todo", bytes: 0 });
    steps.push({ end: items.length, run: (own) => to.take(i, own.map((x) => x.result!)) });
  }

  // ---- hand over, in order, as far as the voices are ready ----
  let step = 0; // the next step
  let head = 0; // its first item
  let held = 0; // bytes of finished voices that wait
  const mixReady = () => {
    for (; step < steps.length; step++) {
      const { end, run } = steps[step];
      for (let k = head; k < end; k++) if (items[k].state !== "done") return;
      const own = items.slice(head, end);
      run(own);
      for (const x of own) {
        held -= x.bytes;
        x.result = undefined;
      }
      head = end;
      if (step % 32 === 0) opts.onProgress?.((0.9 * step) / steps.length);
    }
  };
  const finished = (x: Item, r: VoiceResult) => {
    x.state = "done";
    x.result = r;
    x.bytes = r.voice ? (Array.isArray(r.voice) ? r.voice[0].length * 2 : r.voice.length) * 4 : 0;
    held += x.bytes;
  };
  let scan = 0; // everything before is taken
  const nextTodo = () => {
    while (scan < items.length && items[scan].state !== "todo") scan++;
    return scan < items.length ? items[scan] : undefined;
  };
  /** fill from the cache; the job is cut to its window first, so its name does not depend on the far end of the piece */
  const cached = (x: Item): boolean => {
    if (!dir) return false;
    if (!x.job) {
      const g = readGain(dir, `${x.kind}|${sr}`);
      if (g === null) return false;
      x.value = g;
      x.state = "done";
      return true;
    }
    if (!worthStoring(x.job)) return false;
    x.key ??= jobKey(window(x.job));
    const r = readVoice(dir, x.key);
    if (r) finished(x, r);
    return !!r;
  };
  const setGain = (x: Item, g: number) => {
    x.value = g;
    x.state = "done";
    if (dir) writeGain(dir, `${x.kind}|${sr}`, g);
  };
  let wrote = false;
  let budget = dir ? storeBudget(dir) : 0; // bytes this render may still store
  const renderHere = (x: Item) => {
    if (x.gain) {
      setGain(x, styleGain(INSTRUMENTS[x.gain.instrument], x.gain.style, sr));
      return;
    }
    let r = playVoice(window(x.job!));
    const store = !r.short && dir && x.key && budget > 0;
    if (r.short) r = playVoice(x.job!); // its name covers only the window, so it is not stored
    finished(x, r);
    if (store) {
      writeVoice(dir, x.key!, r);
      wrote = true;
      budget -= x.bytes;
    }
  };

  // ---- a short start here; most small scores and unchanged ones end within it ----
  let spent = 0; // on rendering; reading the cache needs no threads
  for (let x = nextTodo(), last = performance.now(); x; x = nextTodo()) {
    to.signal?.throwIfAborted();
    if (!cached(x)) {
      if (count > 0 && spent >= INLINE_MS) break;
      const t0 = performance.now();
      renderHere(x);
      spent += performance.now() - t0;
    }
    mixReady();
    if (performance.now() - last > 50) {
      await breathe();
      last = performance.now();
    }
  }

  // ---- the rest on the threads ----
  if (nextTodo()) {
    startThreads(count);
    await new Promise<void>((resolve, reject) => {
      let over = false;
      let missed = scan; // cache already asked up to here
      const stop = (e?: unknown) => {
        if (over) return;
        over = true;
        onFree.delete(pump);
        to.signal?.removeEventListener("abort", quit);
        restThreads();
        if (e) reject(e);
        else resolve();
      };
      const quit = () => stop(to.signal!.reason);
      const give = (t: Thread, x: Item) => {
        x.state = "busy";
        t.knows.add(x.kind);
        const id = (t.id = nextId++);
        waiting.set(id, (r) => {
          if (over) return;
          try {
            if (r === null) renderHere(x);
            else if ("error" in r) return stop(new Error(r.error));
            else if ("gain" in r) {
              setGain(x, r.gain);
            } else if ("result" in r) {
              if (r.result.short) {
                // the voice read past its window: it needs the whole curve
                finished(x, playVoice(x.job!));
              } else {
                finished(x, r.result);
                if (x.key) budget -= x.bytes;
              }
            }
            mixReady();
          } catch (e) {
            stop(e);
          }
        });
        const task: Task = x.gain ? { id, gain: x.gain } : { id, job: window(x.job!), ...(dir && x.key && budget > 0 ? { store: { dir, key: x.key } } : {}) };
        if (dir) wrote = true;
        t.worker.postMessage(task);
      };
      const pump = () => {
        if (over) return;
        try {
          mixReady();
          if (!nextTodo()) {
            if (step >= steps.length) stop();
            return;
          }
          if (!threads.length) {
            // no threads on this machine: go on here
            for (let x = nextTodo(); x; x = nextTodo()) {
              if (!cached(x)) renderHere(x);
              mixReady();
            }
            return stop();
          }
          for (const t of threads.slice(0, count)) {
            if (!t.ready || t.id !== undefined) continue;
            const mixed = step;
            const end = Math.min(items.length, Math.max(head + AHEAD_JOBS, steps[step]?.end ?? 0)); // at least the whole note it stands at
            // too much waiting for its turn: only the note the mix stands at (it is being rendered, or is next)
            const first = nextTodo();
            if (!first) break;
            let pick: Item | undefined = first;
            if (held > AHEAD_BYTES) {
              if (scan >= (steps[step]?.end ?? 0)) return;
            } else {
              // prefer a register this thread has calibrated, then one no thread has
              let fresh: Item | undefined, known: Item | undefined;
              for (let i = scan; i < end && !known; i++) {
                const x = items[i];
                if (x.state !== "todo") continue;
                if (i >= missed) {
                  if (held > AHEAD_BYTES) break;
                  missed = i + 1;
                  if (cached(x)) continue;
                }
                if (t.knows.has(x.kind)) known = x;
                else if (!fresh && !threads.some((o) => o.knows.has(x.kind))) fresh = x;
              }
              pick = known ?? fresh ?? nextTodo();
            }
            mixReady();
            if (!pick) break;
            const at = items.indexOf(pick, scan);
            if (at >= end || at >= missed) {
              // nothing to render in reach: what came from the cache has been mixed, so look again from there;
              // if the mix did not move it waits for a note on a thread, and that thread calls again
              if (at < end && step === mixed) {
                missed = at + 1;
                if (!cached(pick)) give(t, pick);
              }
              if (step !== mixed || pick.state === "done") setImmediate(pump);
              if (pick.state === "busy") continue;
              return;
            }
            give(t, pick);
          }
          if (!nextTodo() && step >= steps.length) stop();
        } catch (e) {
          stop(e);
        }
      };
      if (to.signal?.aborted) return quit();
      to.signal?.addEventListener("abort", quit);
      onFree.add(pump);
      pump();
    });
  }
  mixReady();
  if (dir && wrote) trimCache(dir);
}

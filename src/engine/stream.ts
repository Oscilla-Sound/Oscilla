/**
 * Streaming: hear a score from its beginning while the rest is still being rendered. The notes are rendered by time
 * instead of track by track; mix, reverb and master run along behind them.
 *
 * The audio is that of the file (renderScore), sample for sample, but for one number: a file is raised as a whole so its
 * loudest moment reaches -1 dBFS, and that moment is only known at the end. So a stream plays at one constant `gain`: the
 * right one if this score was rendered to its end before, else the one its previous version had (`remember`), else 1.
 * A score with `loop` is played once and rings out.
 */
import { createHash } from "node:crypto";
import type { Score } from "../schema.js";
import { type ParallelOptions, renderVoices } from "./parallel.js";
import { type RenderResult, planScore, softLimit } from "./renderer.js";
import { cacheDir, readGain, writeGain } from "./voiceCache.js";
import { SAMPLE_RATE } from "./wav.js";

export interface StreamOptions extends Pick<ParallelOptions, "sampleRate" | "workers" | "cache" | "onProgress"> {
  /** play at this gain, whatever is remembered; 1 = as mixed */
  gain?: number;
  /** a name for the piece (e.g. its path): after an edit it starts at the gain it had before */
  remember?: string;
}

export interface ScoreStream extends AsyncIterable<Float32Array[]> {
  sampleRate: number;
  /** 1 or 2 */
  channels: number;
  /** what the blocks are raised by, all through */
  gain: number;
  /** is that the gain of the file? false: the file may be louder or a little quieter */
  exact: boolean;
  /** length as written, seconds; the audio goes on until the last notes have rung out */
  seconds: number;
  /** when all is rendered: exactly what renderScore returns (its `gain` is the file's) */
  result: Promise<RenderResult>;
}

/** Start rendering at once. Leaving the loop over the blocks stops the render. */
export function streamScore(score: Score, opts: StreamOptions = {}): ScoreStream {
  const sr = opts.sampleRate ?? SAMPLE_RATE;
  score = structuredClone(score);
  const dir = opts.cache === false ? null : cacheDir();
  const own = `stream|${sr}|${createHash("sha256").update(JSON.stringify(score)).digest("hex")}`;
  const named = opts.remember === undefined ? null : `stream|${sr}|${opts.remember}`;
  const known = opts.gain === undefined && dir ? readGain(dir, own) : null;
  const guess = opts.gain ?? known ?? (dir && named && score.normalize ? readGain(dir, named) : null) ?? 1;
  // a remembered gain may be too much for the new version: its peaks are rounded off then, below that nothing changes
  const limit = known === null && opts.gain === undefined && guess > 1;

  const plan = planScore(score, sr);
  const mix = plan.stream(guess === 1 ? undefined : limit ? (x) => softLimit(Math.fround(x * guess), 0.9, 0.99) : (x) => x * guess);
  const ready: Float32Array[][] = [];
  let over = false;
  let failure: { error: unknown } | undefined;
  let wake: (() => void) | undefined;
  const quit = new AbortController();
  const put = (block: Float32Array[]) => {
    if (block[0].length) {
      ready.push(block);
    }
    wake?.();
  };

  const work = async (): Promise<RenderResult> => {
    await new Promise<void>((r) => setImmediate(r)); // the caller has the stream before the first note is rendered
    await renderVoices(plan, sr, opts, {
      order: mix.order,
      take: (i, voices) => {
        const block = mix.take(i, voices);
        if (block) put(block);
      },
      signal: quit.signal,
    });
    const { rest, result } = mix.end();
    put(rest);
    if (dir) {
      writeGain(dir, own, result.gain);
      if (named) writeGain(dir, named, result.gain);
    }
    opts.onProgress?.(1);
    return result;
  };
  const result = work();
  result.then(
    () => {
      over = true;
      wake?.();
    },
    (error) => {
      over = true;
      failure = { error };
      wake?.();
    },
  );

  return {
    sampleRate: sr,
    channels: score.stereo ? 2 : 1,
    gain: guess,
    exact: known !== null || !score.normalize,
    seconds: plan.seconds,
    result,
    async *[Symbol.asyncIterator]() {
      try {
        for (;;) {
          const block = ready.shift();
          if (block) yield block;
          else if (failure) throw failure.error;
          else if (over) return;
          else await new Promise<void>((r) => (wake = r));
        }
      } finally {
        if (!over) quit.abort();
      }
    },
  };
}

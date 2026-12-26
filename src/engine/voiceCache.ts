/**
 * Rendered notes kept on disk between renders, so changing a few notes of a score renders only those. Each file is one
 * voice, named by a hash of its VoiceJob (all its sound depends on) and of the engine's own code: a changed engine never
 * plays an old sound. The oldest files go first when the folder grows over its limit.
 *
 * OSCILLA_CACHE=off turns it off, OSCILLA_CACHE=/some/folder moves it, OSCILLA_CACHE_MB sets the limit (default 1024).
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, statfsSync, utimesSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { VoiceJob, VoiceResult } from "./renderer.js";

const MAGIC = 0x3143534f; // "OSC1"
const HEAD = 24;
const EXT = ".voice";
const GAIN = ".gain";
/** the physical models are worth a file; a chip or retro voice is rendered about as fast as it is read */
export const worthStoring = (job: VoiceJob): boolean => job.style === "model";

/** Hash of the engine's code (this package's compiled files) and of the runtime whose Math it uses; "" when the files
 * are not there (bundled into another program): then no cache and no threads. */
function engineId(): string {
  try {
    return hashCode();
  } catch {
    return "";
  }
}
function hashCode(): string {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const h = createHash("sha256").update(`${process.version} ${process.arch}`);
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (e.isDirectory()) walk(join(dir, e.name));
      else if (/\.[jt]s$/.test(e.name) && !e.name.endsWith(".d.ts")) h.update(e.name).update(readFileSync(join(dir, e.name)));
    }
  };
  walk(join(root, "engine"));
  walk(join(root, "model"));
  return h.digest("hex");
}
/** read once, when the engine is loaded: it names the code that is running, not what a later build puts on disk */
export const ENGINE_ID = engineId();

/** Name of a job's sound. */
export function jobKey(job: VoiceJob): string {
  const { curve, ...rest } = job;
  const h = createHash("sha256").update(ENGINE_ID).update(JSON.stringify(rest));
  if (curve) h.update(Buffer.from(curve.buffer, curve.byteOffset, curve.byteLength));
  return h.digest("hex").slice(0, 40);
}

/** the system's cache folder for this program */
export function defaultDir(): string {
  if (process.platform === "darwin") return join(homedir(), "Library", "Caches", "oscilla");
  if (process.platform === "win32") return join(process.env.LOCALAPPDATA ?? join(homedir(), "AppData", "Local"), "oscilla", "Cache");
  return join(process.env.XDG_CACHE_HOME || join(homedir(), ".cache"), "oscilla");
}

/** OSCILLA_CACHE: a folder, or a word for off or on (the system's folder) */
export function cacheSetting(): { off: boolean; dir: string } {
  const v = process.env.OSCILLA_CACHE?.trim() ?? "";
  const off = /^(off|0|false|no)$/i.test(v);
  return { off, dir: off || !v || /^(on|1|true|yes)$/i.test(v) ? defaultDir() : v };
}

/** The cache folder (created if missing), or null when it is off or can't be used. */
export function cacheDir(): string | null {
  const { off, dir } = cacheSetting();
  if (!ENGINE_ID || off) return null;
  try {
    mkdirSync(dir, { recursive: true });
    return dir;
  } catch {
    return null;
  }
}

const file = (dir: string, key: string) => join(dir, key + EXT);
const sum = (b: Buffer) => createHash("md5").update(b).digest().readUInt32LE(0);

function put(tmp: string, path: string, data: Buffer | string) {
  try {
    writeFileSync(tmp, data);
    renameSync(tmp, path);
  } catch (e) {
    rmSync(tmp, { force: true });
    throw e;
  }
}
/** used just now: the last to go */
function touch(path: string) {
  try {
    const now = new Date();
    utimesSync(path, now, now);
  } catch {
    // someone else's file: it can still be read
  }
}

/** Layout: magic, channels, length, stored length (the silent end is not stored), byte length of the add-on list, checksum. */
export function writeVoice(dir: string, key: string, r: VoiceResult) {
  try {
    const chans = r.voice ? (Array.isArray(r.voice) ? r.voice : [r.voice]) : [];
    const n = chans[0]?.length ?? 0;
    if (chans.some((c) => c.length !== n)) return;
    let kept = n;
    while (kept > 0 && chans.every((c) => Object.is(c[kept - 1], 0))) kept--;
    const ignored = Buffer.from(JSON.stringify(r.ignored));
    const body = Buffer.concat([...chans.map((c) => Buffer.from(c.buffer, c.byteOffset, kept * 4)), ignored]);
    const head = Buffer.alloc(HEAD);
    [MAGIC, chans.length, n, kept, ignored.length, sum(body)].forEach((v, i) => head.writeUInt32LE(v, i * 4));
    const tmp = join(dir, `${key}.${process.pid}-${Math.floor(Number(process.hrtime.bigint() % 1000000000n))}.tmp`);
    put(tmp, file(dir, key), Buffer.concat([head, body]));
  } catch {
    // a full or read-only disk only means the note is rendered again next time
  }
}

/** The stored voice, or null when there is none (or the file is damaged). */
export function readVoice(dir: string, key: string): VoiceResult | null {
  try {
    const path = file(dir, key);
    const b = readFileSync(path);
    const [magic, nch, n, kept, ign, check] = Array.from({ length: 6 }, (_, i) => b.readUInt32LE(i * 4));
    const body = b.subarray(HEAD);
    if (magic !== MAGIC || body.length !== nch * kept * 4 + ign || sum(body) !== check) return null;
    const chans = Array.from({ length: nch }, (_, c) => {
      const x = new Float32Array(n);
      Buffer.from(x.buffer).set(body.subarray(c * kept * 4, (c + 1) * kept * 4));
      return x;
    });
    touch(path);
    return { voice: nch === 0 ? null : nch === 1 ? chans[0] : [chans[0], chans[1]], ignored: JSON.parse(body.subarray(nch * kept * 4).toString()) };
  } catch {
    return null;
  }
}

const gainFile = (dir: string, id: string) => join(dir, createHash("sha256").update(ENGINE_ID).update(id).digest("hex").slice(0, 40) + GAIN);

/** An instrument's loudness match (styleGain), as text: a number survives that exactly. */
export function writeGain(dir: string, id: string, gain: number) {
  try {
    const path = gainFile(dir, id);
    const tmp = `${path}.${process.pid}.tmp`;
    put(tmp, path, `${gain} ${sum(Buffer.from(String(gain)))}`);
  } catch {
    // measured again next time
  }
}

export function readGain(dir: string, id: string): number | null {
  try {
    const path = gainFile(dir, id);
    const [text, check] = readFileSync(path, "utf8").split(" ");
    const g = Number(text);
    if (!(g > 0) || Number(check) !== sum(Buffer.from(text))) return null;
    touch(path);
    return g;
  } catch {
    return null;
  }
}

function limit(): number {
  const mb = Number(process.env.OSCILLA_CACHE_MB?.trim() || 1024);
  return (Number.isFinite(mb) && mb >= 0 ? mb : 1024) * 1024 * 1024;
}

/** Bytes one render may add: what the folder keeps after a trim, and never more than a quarter of the free disk. */
export function storeBudget(dir: string): number {
  try {
    const d = statfsSync(dir);
    return Math.min(0.8 * limit(), (d.bavail * d.bsize) / 4);
  } catch {
    return 0.8 * limit();
  }
}

const OWN = /^[0-9a-f]{40}\.(voice|gain|.*\.tmp)$/;
/** Delete the least recently used voices until the folder is under its limit. */
export function trimCache(dir: string) {
  const max = limit();
  try {
    const files = readdirSync(dir)
      .filter((f) => OWN.test(f)) // the folder may be shared with other files
      .flatMap((f) => {
        const path = join(dir, f);
        try {
          const s = statSync(path);
          if (!s.isFile()) return [];
          return [{ path, size: s.size, at: s.mtimeMs, tmp: f.endsWith(".tmp") }];
        } catch {
          return []; // another render just removed it
        }
      });
    let total = files.reduce((a, f) => a + f.size, 0);
    const full = total > max;
    for (const f of files.sort((a, b) => a.at - b.at)) {
      const stale = f.tmp && Date.now() - f.at > 3600e3; // left by a render that was stopped
      if (!stale && !(full && total > 0.8 * max)) continue;
      try {
        rmSync(f.path, { force: true });
        total -= f.size;
      } catch {
        // in use, or not ours: the next one
      }
    }
  } catch {
    // nothing to trim
  }
}

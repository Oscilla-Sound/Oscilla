/**
 * `oscilla play`: a small page in the browser that plays a score while it is still being rendered. The browser is the one
 * audio player every system has, so nothing needs to be installed. The server listens on this computer only and ends
 * when the page is closed.
 */
import { spawn } from "node:child_process";
import { createServer, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import type { ScoreStream } from "./engine/stream.js";

/** the page needs a moment to come back after a reload */
const LEAVE_MS = 4000;

export interface Player {
  url: string;
  /** settles when the page was closed (or `close` was called) */
  closed: Promise<void>;
  close(): void;
}

export async function startPlayer(stream: ScoreStream, title: string, port = 0): Promise<Player> {
  const blocks: Buffer[] = [];
  let state: "rendering" | "done" | "failed" = "rendering";
  let error = "";
  const followers = new Set<() => void>();
  const tell = () => {
    for (const f of [...followers]) f();
  };
  void (async () => {
    try {
      for await (const b of stream) {
        const x = new Float32Array(b[0].length * b.length);
        b.forEach((c, k) => {
          for (let i = 0; i < c.length; i++) x[i * b.length + k] = c[i];
        });
        blocks.push(Buffer.from(x.buffer));
        tell();
      }
      state = "done";
    } catch (e) {
      state = "failed";
      error = e instanceof Error ? e.message : String(e);
    }
    tell();
  })();

  /** everything so far, then the rest as it comes */
  const sendAudio = (res: ServerResponse) => {
    let sent = 0;
    let busy = false;
    const go = () => {
      if (busy) return;
      while (sent < blocks.length) {
        if (!res.write(blocks[sent++])) {
          busy = true;
          res.once("drain", () => {
            busy = false;
            go();
          });
          return;
        }
      }
      if (state === "rendering") return;
      followers.delete(go);
      if (state === "done") res.end();
      else res.destroy();
    };
    followers.add(go);
    res.on("close", () => followers.delete(go));
    go();
  };

  let finish = () => {};
  const closed = new Promise<void>((r) => (finish = r));
  let pages = 0;
  let leaving: NodeJS.Timeout | undefined;
  let origin = "";
  const server = createServer((req, res) => {
    // another site must not reach this server under a name of its own
    if (`http://${req.headers.host}` !== origin || req.method !== "GET") return void res.writeHead(403).end();
    const send = (type: string, body: string) => res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }).end(body);
    switch (new URL(req.url ?? "/", origin).pathname) {
      case "/":
        return void send("text/html; charset=utf-8", PAGE);
      case "/player.js":
        return void send("text/javascript; charset=utf-8", WORKLET);
      case "/info":
        return void send("application/json", JSON.stringify({ title, seconds: stream.seconds, sampleRate: stream.sampleRate, channels: stream.channels, gain: stream.gain }));
      case "/result":
        return void stream.result.then(
          (r) => send("application/json", JSON.stringify({ gain: r.gain, warnings: r.warnings })),
          () => send("application/json", JSON.stringify({ error: error || "The render stopped." })),
        );
      case "/audio":
        res.writeHead(200, { "Content-Type": "application/octet-stream", "Cache-Control": "no-store" });
        return sendAudio(res);
      case "/here":
        // stays open as long as the page does
        res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store" });
        res.write(":\n\n");
        pages++;
        clearTimeout(leaving);
        res.on("close", () => {
          if (--pages === 0) leaving = setTimeout(close, LEAVE_MS);
        });
        return;
      default:
        res.writeHead(404).end();
    }
  });
  const close = () => {
    clearTimeout(leaving);
    server.close();
    server.closeAllConnections();
    finish();
  };
  await new Promise<void>((ok, no) => {
    server.once("error", no);
    server.listen(port, "127.0.0.1", ok);
  });
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { url: `${origin}/`, closed, close };
}

/** Open an address in the default browser; false if there is no way to. */
export function openBrowser(url: string): Promise<boolean> {
  const [cmd, args] = process.platform === "darwin" ? ["open", [url]] : process.platform === "win32" ? ["rundll32", ["url.dll,FileProtocolHandler", url]] : ["xdg-open", [url]];
  return new Promise((done) => {
    const p = spawn(cmd as string, args as string[], { stdio: "ignore", detached: true });
    p.on("error", () => done(false));
    p.on("spawn", () => {
      p.unref();
      done(true);
    });
  });
}

/** Plays the samples exactly as they come; when they run out it waits until there is a second more. */
const WORKLET = `
registerProcessor("player", class extends AudioWorkletProcessor {
  constructor(o) {
    super();
    this.ch = o.processorOptions.channels;
    this.parts = []; this.length = 0; this.at = 0; this.part = 0; this.from = 0;
    this.on = false; this.end = false; this.wait = true; this.tick = 0;
    this.port.onmessage = ({ data: d }) => {
      if (d.samples) { this.parts.push(d.samples); this.length += d.samples.length / this.ch; }
      if (d.end) this.end = true;
      if (d.on !== undefined) this.on = d.on;
      if (d.at !== undefined) { this.at = Math.max(0, Math.min(d.at, this.length)); this.part = 0; this.from = 0; this.wait = true; }
      this.say();
    };
  }
  say() { this.port.postMessage({ at: this.at, length: this.length, wait: this.wait, over: this.end && this.at >= this.length }); }
  process(_, [out]) {
    if (this.wait && (this.end || this.length - this.at > sampleRate)) this.wait = false;
    if (this.on && !this.wait) {
      for (let i = 0; i < out[0].length; i++) {
        if (this.at >= this.length) { if (this.end) this.on = false; else this.wait = true; this.say(); break; }
        while (this.at - this.from >= this.parts[this.part].length / this.ch) this.from += this.parts[this.part++].length / this.ch;
        const p = this.parts[this.part], k = (this.at - this.from) * this.ch;
        out[0][i] = p[k]; if (out[1]) out[1][i] = p[k + this.ch - 1];
        this.at++;
      }
    }
    if (++this.tick % 24 === 0) this.say();
    return true;
  }
});`;

const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Oscilla</title>
<link rel="icon" href="data:,">
<style>
  :root { color-scheme: light dark; --bg: #f7f6f3; --ink: #1d1c1a; --soft: #6f6b64; --line: #dcd8d0; --mid: #b9b3a7; --go: #1f6f5c; --on: #fff; }
  @media (prefers-color-scheme: dark) { :root { --bg: #181715; --ink: #efece6; --soft: #a19c92; --line: #37342f; --mid: #5d584f; --go: #58b79d; --on: #10211c; } }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: var(--bg); color: var(--ink); font: 16px/1.5 system-ui, sans-serif; }
  main { width: min(560px, 100% - 40px); }
  h1 { font-size: 24px; line-height: 1.3; margin: 0 0 24px; overflow-wrap: anywhere; text-wrap: balance; }
  .row { display: flex; align-items: center; gap: 18px; }
  button { flex: none; width: 64px; height: 64px; border: 0; border-radius: 50%; background: var(--go); color: var(--on); cursor: pointer; display: grid; place-items: center; }
  button:focus-visible, input:focus-visible { outline: 3px solid var(--mid); outline-offset: 3px; }
  svg { width: 26px; height: 26px; fill: currentColor; }
  .bar { flex: 1; min-width: 0; }
  input { -webkit-appearance: none; appearance: none; display: block; width: 100%; height: 24px; margin: 0; background: transparent; cursor: pointer; }
  input::-webkit-slider-runnable-track { height: 6px; border-radius: 3px; background: var(--track); }
  input::-moz-range-track { height: 6px; border-radius: 3px; background: var(--track); }
  input::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 16px; margin-top: -5px; border-radius: 50%; background: var(--go); }
  input::-moz-range-thumb { width: 16px; height: 16px; border: 0; border-radius: 50%; background: var(--go); }
  .time { display: flex; justify-content: space-between; color: var(--soft); font-size: 14px; font-variant-numeric: tabular-nums; }
  #note { color: var(--soft); font-size: 14px; min-height: 42px; margin: 20px 0 0; }
</style>
</head>
<body>
<main>
  <h1 id="title"></h1>
  <div class="row">
    <button id="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path id="icon" d="M7 4l13 8-13 8z"/></svg></button>
    <div class="bar">
      <input id="seek" type="range" min="0" max="1" step="any" value="0">
      <div class="time"><span id="now">0:00</span><span id="all"></span></div>
    </div>
  </div>
  <p id="note" role="status"></p>
</main>
<script type="module">
const ko = navigator.language.startsWith("ko");
const T = ko
  ? { play: "재생", pause: "일시정지", seek: "재생 위치", making: "뒷부분을 만드는 중이에요. 지금 바로 들을 수 있어요.", wait: "조금만 기다려 주세요. 다음 부분을 만들고 있어요.", quiet: "처음 듣는 버전이라 파일보다 작게 들릴 수 있어요. 처음부터 다시 재생하면 파일과 같은 음량이 돼요.", failed: "만들지 못했어요: ", gone: "연결이 끊겼어요. 터미널에서 다시 실행해 주세요." }
  : { play: "Play", pause: "Pause", seek: "Position", making: "Still rendering the rest. You can listen now.", wait: "One moment: rendering the next part.", quiet: "First time for this version, so it may sound quieter than the file. Play from the start again for the file's level.", failed: "Could not render: ", gone: "The connection was lost. Run the command again." };
document.documentElement.lang = ko ? "ko" : "en";
const $ = (id) => document.getElementById(id);
const info = await (await fetch("/info")).json();
new EventSource("/here");
document.title = info.title + " · Oscilla";
$("title").textContent = info.title;
$("seek").setAttribute("aria-label", T.seek);
const ctx = new AudioContext({ sampleRate: info.sampleRate });
await ctx.audioWorklet.addModule("/player.js");
const node = new AudioWorkletNode(ctx, "player", { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { channels: info.channels } });
const level = new GainNode(ctx);
node.connect(level).connect(ctx.destination);
let on = false, at = 0, length = 0, wait = true, all = false, over = false, lift = null, heard = false, held = false, problem = "";
const clock = (n) => { const s = Math.floor(n / info.sampleRate); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const total = () => (all ? length : Math.max(length, info.seconds * info.sampleRate));
const draw = () => {
  $("icon").setAttribute("d", on ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4l13 8-13 8z");
  $("play").setAttribute("aria-label", on ? T.pause : T.play);
  if (!held) $("seek").value = at / total();
  const a = (100 * (held ? $("seek").value : at / total())) + "%", b = (100 * length / total()) + "%";
  $("seek").style.setProperty("--track", "linear-gradient(to right, var(--go) " + a + ", var(--mid) " + a + " " + b + ", var(--line) " + b + ")");
  $("seek").setAttribute("aria-valuetext", clock(at));
  $("now").textContent = clock(at);
  $("all").textContent = clock(total());
  $("note").textContent = problem || (on && wait && !all ? T.wait : !all ? T.making : lift !== null && Math.abs(lift - 1) > 0.05 && heard && level.gain.value !== lift ? T.quiet : "");
};
// the level never changes in the middle: only when playing from the start
const fix = () => { if (lift !== null) level.gain.value = lift; };
const go = (to) => { at = to; if (to === 0) fix(); node.port.postMessage({ at: to }); };
node.port.onmessage = ({ data: d }) => { ({ at, wait, over } = d); if (over && on) on = false; draw(); };
$("play").onclick = () => {
  if (!on && over) go(0);
  if (!heard) fix();
  on = !on; heard = true; over = false;
  ctx.resume();
  node.port.postMessage({ on });
  draw();
};
$("seek").oninput = () => { held = true; draw(); };
$("seek").onchange = () => { held = false; go(Math.min(length, Math.round($("seek").value * total()))); };
addEventListener("keydown", (e) => { if (e.key === " " && e.target !== $("play")) { e.preventDefault(); $("play").click(); } });
draw();
fetch("/result").then((r) => r.json()).then((r) => { if (r.error) problem = T.failed + r.error; else lift = r.gain / info.gain; draw(); }, () => {});
try {
  const reader = (await fetch("/audio")).body.getReader();
  const frame = 4 * info.channels;
  let rest = new Uint8Array(0);
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const whole = new Uint8Array(rest.length + value.length);
    whole.set(rest); whole.set(value, rest.length);
    const n = whole.length - (whole.length % frame);
    rest = whole.slice(n);
    if (!n) continue;
    const samples = new Float32Array(whole.buffer.slice(0, n));
    length += n / frame;
    node.port.postMessage({ samples }, [samples.buffer]);
    draw();
  }
  all = true;
  node.port.postMessage({ end: true });
} catch { problem ||= T.gone; }
draw();
</script>
</body>
</html>
`;

// Oscilla studio: tune the "model" instruments by ear, one note and one layer at a time.
//   npm run studio            (then open http://127.0.0.1:5178)
// Local only: binds to 127.0.0.1.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const STUDIO = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(STUDIO, "..", "..");
const PORT = +(process.env.PORT ?? 5178);

// ---- "model" style page: listen to one note layer by layer, tune design parameters ----
// Uses the compiled engine in dist/ (run `npm run build` and restart the server after code changes).
const modelLib = async () => {
  const m = await import("../../dist/model/index.js");
  const { mulberry32 } = await import("../../dist/engine/oscillators.js");
  const { encodeWav } = await import("../../dist/engine/wav.js");
  return { ...m, mulberry32, encodeWav };
};
const specFor = (inst, params, midi) => {
  const b = inst.build({ ...inst.params, ...params });
  return typeof b === "function" ? b(midi) : b;
};
async function modelApi(req, res, what) {
  const L = await modelLib();
  if (what === "list") {
    return json(res, Object.values(L.MODELS).map((m) => ({ name: m.name, family: m.family, params: m.params, meta: m.meta })));
  }
  const b = await body(req);
  const inst = L.MODELS[b.name];
  if (!inst) return send(res, 404, "text/plain", "unknown model");
  if (what === "render") {
    const spec = specFor(inst, b.params ?? {}, b.midi);
    if (!spec) return json(res, { error: `no sound mapped to midi ${b.midi}` }, 400);
    const layers = L.resolveAddOns(spec, b.art ?? "normal", b.addons).list.map((a) => a.def.id);
    const ctx = { midi: b.midi, freq: 440 * 2 ** ((b.midi - 69) / 12), dur: b.dur ?? 1.5, vel: b.vel ?? 0.7, sampleRate: 44100, rng: L.mulberry32(b.seed ?? 1), articulation: b.art ?? "normal", attackScale: 1 };
    const out = L.renderModelNote(ctx, spec, { skip: b.skip ?? [], baseOnly: !!b.baseOnly, addons: b.addons });
    const chans = Array.isArray(out) ? out : [out];
    let peak = 0;
    for (const c of chans) for (const v of c) peak = Math.max(peak, Math.abs(v));
    const k = peak > 0 ? 0.8 / peak : 1;
    for (const c of chans) for (let i = 0; i < c.length; i++) c[i] *= k;
    return json(res, { layers, peakDb: 20 * Math.log10(peak || 1e-9), wav: L.encodeWav(chans).toString("base64") });
  }
  if (what === "save") {
    const dir = path.join(ROOT, "out", "studio", "model");
    fs.mkdirSync(dir, { recursive: true });
    const params = { ...inst.params, ...b.params };
    fs.writeFileSync(path.join(dir, `${b.name}.params.json`), JSON.stringify(params, null, 2));
    const ts = Object.entries(params).map(([k, v]) => `  ${k}: ${v},`).join("\n");
    return json(res, { path: path.relative(ROOT, path.join(dir, `${b.name}.params.json`)), ts: `{\n${ts}\n}` });
  }
  return send(res, 404, "text/plain", "not found");
}
const body = (req) => new Promise((ok, bad) => { let s = ""; req.on("data", (c) => (s += c)); req.on("end", () => { try { ok(s ? JSON.parse(s) : {}); } catch (e) { bad(e); } }); });
const send = (res, code, type, data) => { res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store" }); res.end(data); };
const json = (res, data, code = 200) => send(res, code, "application/json", JSON.stringify(data));

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    const p = url.pathname;
    if (p === "/" || p === "/model") return send(res, 200, "text/html; charset=utf-8", fs.readFileSync(path.join(STUDIO, "web", "model.html")));
    const mm = /^\/api\/model\/(list|render|save)$/.exec(p);
    if (mm) return modelApi(req, res, mm[1]);
    return send(res, 404, "text/plain", "not found");
  } catch (e) {
    return json(res, { error: String(e?.message ?? e) }, 500);
  }
}).listen(PORT, "127.0.0.1", () => console.log(`Oscilla studio: http://127.0.0.1:${PORT}`));

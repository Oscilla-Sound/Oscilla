// Voice listening page: presets, settings and syllables by ear. Writes one self-contained file, out/voice.html.
import { build } from "esbuild";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const dir = new URL("../tools/voice/", import.meta.url);
const js = (await build({ entryPoints: [fileURLToPath(new URL("worker.ts", dir))], bundle: true, platform: "browser", minify: true, write: false })).outputFiles[0].text;
const html = fs.readFileSync(new URL("template.html", dir), "utf8").replace("/*WORKER*/", () => js.replace(/<\/script/gi, "<\\/script"));
const out = new URL("../out/voice.html", import.meta.url);
fs.mkdirSync(new URL("./", out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`${fileURLToPath(out)} (${Math.round(html.length / 1024)} kB)`);

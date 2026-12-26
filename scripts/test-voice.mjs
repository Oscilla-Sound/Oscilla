// The singing voice: settings of single notes inside one breath, and the singers' bodies.
import { parseScore, renderScore } from "../dist/engine/index.js";
import { parseSyllable } from "../dist/model/physical/syllable.js";
import { BODY_SETTINGS, EDGE_SETTINGS, VOICE_PRESETS, VOICE_SETTING_IDS, voiceParams, voiceSettings } from "../dist/model/instruments/voice_phys.js";

let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  if (!ok) failed++;
};
const SR = 44100;
const score = (second = {}, first = {}, track = {}) => ({
  bpm: 120, style: "model", reverb: 0, humanize: 0, normalize: false,
  tracks: [{ instrument: "voice", ...track, notes: [
    { pitch: "E4", start_beat: 1, duration_beats: 2, syllable: "na", ...first },
    { pitch: "G4", start_beat: 3, duration_beats: 2, syllable: "na", ...second },
  ] }],
});
const sing = (s) => {
  const r = renderScore(parseScore(s));
  return { x: Object.values(r).flat().find((v) => v instanceof Float32Array), warnings: r.warnings ?? r.stats?.warnings ?? [] };
};
/** largest difference between two renders from a to b seconds, against the peak */
const diff = (p, q, a, b) => {
  let d = 0, m = 0;
  for (let i = Math.round(a * SR); i < Math.round(b * SR); i++) {
    d = Math.max(d, Math.abs((p[i] ?? 0) - (q[i] ?? 0)));
    m = Math.max(m, Math.abs(p[i] ?? 0));
  }
  return d / m;
};
const plain = sing(score()).x;
const body = new Set(BODY_SETTINGS);
// the first vowel sounds from 0.5 s, the second from 1.5 s; its consonant and the turn begin after 1.3 s
for (const [id, key] of Object.entries(VOICE_SETTING_IDS)) {
  const x = sing(score({ addons: { [id]: key === "glide" ? 0.9 : 0.95 } })).x;
  // (a slow glide leaves the note before it a little earlier)
  const before = diff(plain, x, 0.4, key === "glide" ? 1.05 : 1.2), after = diff(plain, x, 1.4, 2.4);
  if (body.has(key)) check(before < 1e-7 && after === 0, `${id} on a later note leaves the singer's body alone`);
  else if (EDGE_SETTINGS.first.includes(key)) check(before < 1e-7 && after < 1e-6, `${id} belongs to the first note of a breath`);
  else check(before < 1e-7 && after > 0.02, `${id} on a later note changes that note only`);
}
check(diff(plain, sing(score({ vibrato: "expressive" })).x, 1.4, 2.4) > 0.02, "a later note has its own vibrato");
check(diff(sing(score({}, {}, { addons: { "voice.breath": 0.5 } })).x, sing(score({ addons: { "voice.breath": 0.5 } }, { addons: { "voice.breath": 0.5 } })).x, 0.4, 2.4) === 0, "a track setting equals the same setting on every note");
{
  // no jump where the settings turn: the largest step between two samples stays that of a plain phrase
  const step = (x) => x.reduce((m, v, i) => (i ? Math.max(m, Math.abs(v - x[i - 1])) : 0), 0) / x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const x = sing(score({ articulation: "legato", syllable: "a", addons: { "voice.breath": 0.6, "voice.firmness": 0.1, "voice.falsetto": 1 } })).x;
  check(step(x) < 2 * step(plain), "settings turn without a click");
}
{
  let message = "";
  try { sing(score({ addons: { "voice.nothing": 1 } })); } catch (e) { message = e.message; }
  check(message.includes("voice.nothing"), "a wrong setting on a later note is an error");
}
/** level from a to b seconds, dB */
const level = (x, a, b) => {
  let e = 0;
  for (let i = Math.round(a * SR); i < Math.round(b * SR); i++) e += (x[i] ?? 0) ** 2;
  return 10 * Math.log10(e / ((b - a) * SR) + 1e-14);
};
{
  // pronunciation: the second note starts at 1.5 s
  const two = (syllable, pitch = "E4") => sing(score({ syllable, pitch }, { syllable: "아", pitch })).x;
  const dip = (syllable) => {
    const x = two(syllable), vowel = level(x, 1.1, 1.3);
    let low = 0, ms = 0;
    for (let t = 1.34; t < 1.6; t += 0.002) {
      const l = level(x, t, t + 0.01) - vowel;
      low = Math.min(low, l);
      if (l < -6) ms += 2;
    }
    return { low, ms };
  };
  const [g, kk, r, d] = ["가", "까", "라", "다"].map(dip);
  check(g.low > kk.low + 6 && g.ms < kk.ms - 30, `a plain stop between vowels is voiced and short (${g.low.toFixed(0)} dB, ${g.ms} ms; tense ${kk.low.toFixed(0)} dB, ${kk.ms} ms)`);
  check(r.ms < 60 && r.low > d.low + 6, `r is a quick tap (${r.low.toFixed(0)} dB, ${r.ms} ms)`);
  for (const pitch of ["C4", "G4", "E5"]) {
    const a = level(two("아", pitch), 1.8, 2.3);
    const off = ["우", "으", "이", "오"].map((s) => level(two(s, pitch), 1.8, 2.3) - a);
    check(off.every((x) => x > -11 && x < 6), `narrow vowels keep up with a on ${pitch} (${off.map((x) => x.toFixed(0)).join(", ")} dB)`);
  }
  {
    // plain s lets some breath out before the folds sound, tense s does not
    const s1 = sing(score({}, { syllable: "사", pitch: "E4" })).x, s2 = sing(score({}, { syllable: "싸", pitch: "E4" })).x;
    const rise = (x) => level(x, 0.505, 0.525) - level(x, 0.8, 1.2);
    check(rise(s1) < rise(s2) - 2, `the tone comes later after ㅅ than after ㅆ (${rise(s1).toFixed(0)}, ${rise(s2).toFixed(0)} dB)`);
  }
  {
    // one tongue tip makes both sounds: it slides from place to place, a jump clicks (was 40-55 dB)
    const click = (x) => {
      const d = new Float32Array(x.length);
      for (let i = 3; i < x.length; i++) d[i] = Math.abs(x[i] - 3 * x[i - 1] + 3 * x[i - 2] - x[i - 3]);
      const top = (from, to) => { let m = 1e-5; for (let i = Math.max(0, from); i < Math.min(d.length, to); i++) m = Math.max(m, d[i]); return m; };
      let worst = 0;
      for (let i = Math.round(0.67 * 44100); i < 0.84 * 44100; i += 22) {
        const c = top(i, i + 44);
        if (c > 1e-4) worst = Math.max(worst, 20 * Math.log10(c / Math.max(top(i - 1400, i - 250), top(i + 300, i + 1450))));
      }
      return worst;
    };
    for (const [a, b] of [["달", "려"], ["둘", "누"], ["를", "따"], ["올", "라"], ["난", "다"]]) {
      const x = sing(score({ syllable: b, pitch: "F#4", start_beat: 1.55 }, { syllable: a, duration_beats: 0.55 })).x;
      check(click(x) < 15, `no click between ${a} and ${b} (${click(x).toFixed(0)} dB)`);
    }
  }
  check(parseSyllable("시").consonant === parseSyllable("sha").consonant && parseSyllable("사").consonant !== parseSyllable("시").consonant, "s before i is made at the palate");
  check(parseSyllable("lawng").vowel === "aw" && parseSyllable("lawng").coda === parseSyllable("롱").coda, "aw is the open English o");
  check(parseSyllable("져").glide === null && parseSyllable("겨").glide === "i", "져 is sung 저");
  check(diff(sing(score({ syllable: "ra" }, { syllable: "dal" })).x, sing(score({ syllable: "la" }, { syllable: "dal" })).x, 0.4, 2.4) === 0, "ㄹ after a final ㄹ is a second l");
}
{
  // the breath: phrases that start after 1.2 s of silence and end at 3.2 s (60 bpm)
  const one = (addons = {}, syllable = "아", start = 1.2, more = []) => sing({ bpm: 60, style: "model", reverb: 0, humanize: 0, normalize: false, seed: 5,
    tracks: [{ instrument: "voice", addons, notes: [{ pitch: "E4", start_beat: start, duration_beats: 2, syllable }, ...more] }] }).x;
  const tone = (x) => level(x, 1.6, 2.4), air = (x) => level(x, 0.4, 1.0) - tone(x);
  const n = one(), off = one({ "voice.inhale": 0 }), near = one({ "voice.inhale": 1 });
  check(off.subarray(0, 1.1 * SR).every((v) => Math.abs(v) < 1e-4), "voice.inhale 0: silence before the phrase");
  check(air(n) > -50 && air(n) < -30 && air(near) > air(n) + 8 && air(near) < -15, `a quiet breath before a phrase (${air(n).toFixed(0)} dB, at 1: ${air(near).toFixed(0)} dB)`);
  check(Math.abs(one({}, "아", 0)[0]) < 1e-3 && diff(one({}, "아", 0.1), one({ "voice.inhale": 0 }, "아", 0.1), 0, 2) === 0, "no breath where there is no time for one");
  // (without the breath in)
  const at = (a, b, add) => { const x = one({ "voice.inhale": 0, ...add }); return level(x, a, b) - tone(x); };
  check(at(1.12, 1.18, { "voice.onset": 0 }) > at(1.12, 1.18, { "voice.onset": 1 }) + 20, "voice.onset 0: air before the tone");
  check(at(1.2, 1.23, { "voice.onset": 1 }) > at(1.2, 1.23, { "voice.onset": 0.25 }) + 3, "voice.onset 1: the tone is there at once");
  const [cut, plainEnd, fade, sigh] = [0, 0.3, 0.65, 1].map((e) => [at(2.9, 3.1, { "voice.ending": e }), at(3.24, 3.3, { "voice.ending": e })]);
  check(cut[0] > -4 && cut[1] < plainEnd[1] - 8, "voice.ending 0: full to the end, then cut off");
  check(fade[0] < plainEnd[0] - 6, "voice.ending 0.65: fades away");
  check(sigh[1] > cut[1] && sigh[1] > -45, `voice.ending 1: breath after the tone (${sigh[1].toFixed(0)} dB)`);
  const long = (support) => { const x = one({ "voice.support": support }, "아", 1.2, Array.from({ length: 5 }, (_, k) => ({ pitch: "E4", start_beat: 3.2 + 2 * k, duration_beats: 2, syllable: "나" }))); return level(x, 11.6, 12.6) - level(x, 1.6, 2.6); };
  const [weak, natural, even] = [0.2, 0.6, 1].map(long);
  check(even > -1 && natural < even - 1 && natural > -6 && weak < natural - 0.5, `a long phrase uses up the breath (${[weak, natural, even].map((v) => v.toFixed(1)).join(", ")} dB)`);
}
for (const [name, p] of Object.entries(VOICE_PRESETS)) {
  const [lo] = p.range;
  const x = sing({ bpm: 120, style: "model", tracks: [{ instrument: "voice", voice: name, notes: [{ pitch: lo, start_beat: 1, duration_beats: 1, syllable: "la" }] }] }).x;
  check(x.every(Number.isFinite) && x.some((v) => Math.abs(v) > 0.01), `${name} sings`);
}
{
  let ok = true;
  for (const gender of [0, 1]) for (const age of [0.05, 0.3, 0.85]) for (const depth of [0, 1]) for (const throat of [0, 1]) for (const larynx of [0, 1]) {
    const v = voiceParams({ ...voiceSettings(), gender, age, depth, throat, larynx });
    ok &&= v.velumJ > v.epiN && v.velumJ < v.N - 4 && Object.values(v.vowels).every((q) => [q.jaw, q.tongueFront, q.tongueHigh, q.lipRound].every((u) => u >= 0 && u <= 1));
  }
  check(ok, "every corner of the body settings is a possible mouth");
}
{
  // two singers whose tubes have the same length but not the same larynx: neither may borrow the other's mouth
  const mouth = (addons) => JSON.stringify(["i", "e", "o"].map((v) => voiceParams(voiceSettings("warm_female", addons)).vowelAt(v, 660)));
  const first = mouth({ "voice.gender": 0, "voice.depth": 0.1 });
  check(first !== mouth(), "a singer's mouth does not depend on who sang before");
}
if (failed) { console.error(`${failed} failed`); process.exit(1); }
console.log("voice: all passed");

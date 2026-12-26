/**
 * The singers of `voice`: a handful of settings (VOICE_DEFAULTS) turned into the sizes of one body by voiceParams, and named
 * singers and choirs as points in that space (VOICE_PRESETS). The sound itself: physical/voice.ts; syllables: physical/syllable.ts.
 *
 * Design values. Tract length by age and sex: order of magnitude of Fitch & Giedd 1999; fold length: Titze 1989; ageing (tremor,
 * leak, weaker lungs): direction from the voice-ageing literature, amounts by ear. No numbers measured from recordings.
 */
import type { InstrumentModel, ModelSpec, ParamMeta } from "../types.js";
import { AIR_FIRST, renderPhrase, type SungInput, type VoiceParams } from "../physical/voice.js";
import { VOWEL_TARGETS, type VowelTarget } from "../physical/syllable.js";
import { C, fitVowel, placeIn, type Pose, resonancesOf, type TractBody } from "../physical/tract.js";
import type { InstrumentDef } from "../../engine/types.js";
import { mulberry32 } from "../../engine/oscillators.js";

const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x);
const smooth = (x: number, a: number, b: number): number => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};

/** A singer. 0..1 unless noted. */
export const VOICE_DEFAULTS = {
  gender: 1, // 0 = man, 1 = woman
  age: 0.26, // years / 100
  depth: 0.5, // 0 = small and bright, 1 = big and dark: length of the tract, ± 11 %
  throat: 0.5, // 0 = short, narrow throat and big mouth, 1 = long, wide throat and small mouth
  larynx: 0.5, // height of the larynx: 0 = low (opera), 1 = high (pop, speech)
  breath: 0.15,
  firmness: 0.45, // 0 = soft and round, 1 = firm, carries
  nasal: 0,
  vibrato: 0.38, // depth, × 60 cents
  vibRate: 5.5, // Hz
  pitchDrift: 0.1, // spread of the pitch miss per note, × 35 cents
  glide: 0.3, // time to the next pitch: 0 = 10 ms, 0.3 = 64 ms, 1 = 300 ms (stepTime)
  falsetto: 0.45, // 0 = stays in chest voice, 1 = head voice early
  diction: 0.25, // 0 = crisp, 1 = sounds melt into each other
  onset: 0.45, // start of a phrase: 0 = breath first, 0.25 = soft, 1 = folds shut first
  scoop: 0.1, // starts below the first note, × 200 cents
  inhale: 0.3, // how loud the breath before a phrase is
  support: 0.6, // how long a breath lasts
  ending: 0.3, // end of a phrase: 0 = cut off, 0.65 = fades away, 1 = dissolves into breath
  ensemble: 1, // singers, 1 .. 6
};
export type VoiceSettings = typeof VOICE_DEFAULTS & Record<string, number>;

const META = {
  gender: { min: 0, max: 1, step: 0.05, effect: "0 = man … 1 = woman: length of the vocal tract and folds, size of the windpipe" },
  age: { min: 0.05, max: 0.85, step: 0.01, effect: "age ÷ 100: a child's small tract and folds grow up by 18; from about 55 the voice trembles, leaks and weakens" },
  depth: { min: 0, max: 1, step: 0.05, effect: "a longer tract: bigger and darker" },
  throat: { min: 0, max: 1, step: 0.05, effect: "how the tract is shared out: 0 = narrow throat, big mouth: open, forward … 1 = wide throat, small mouth: hollow, covered" },
  larynx: { min: 0, max: 1, step: 0.05, effect: "height of the larynx: 0 = low: longer tract, wide throat, dark and round as in opera … 1 = high: bright and close to speech, as in pop" },
  breath: { min: 0, max: 1, step: 0.05, effect: "folds stay apart: air leaks and hisses, softer harmonics" },
  firmness: { min: 0, max: 1, step: 0.05, effect: "folds close faster and more fully, tighter tube above them: brighter, carries further" },
  nasal: { min: 0, max: 1, step: 0.05, effect: "soft palate left open: part of the sound goes through the nose" },
  vibrato: { min: 0, max: 1, step: 0.05, effect: "vibrato depth, × 60 cents (0 = straight tone); deeper also starts sooner" },
  vibRate: { min: 3.5, max: 7.5, step: 0.1, effect: "vibrato rate, Hz" },
  pitchDrift: { min: 0, max: 1, step: 0.05, effect: "how far notes miss their pitch by chance, and how unsteady they are" },
  glide: { min: 0, max: 1, step: 0.05, effect: "how long the pitch takes to the next note: 0 = 10 ms, 0.3 = 64 ms, 1 = 300 ms" },
  falsetto: { min: 0, max: 1, step: 0.05, effect: "register change: 0 = chest voice stays longer (belting), 1 = light head voice early" },
  diction: { min: 0, max: 1, step: 0.05, effect: "how slowly jaw, tongue and lips move" },
  onset: { min: 0, max: 1, step: 0.05, effect: "how a phrase begins: 0 = breath first, 0.25 = soft … 1 = firm, folds shut before the tone" },
  scoop: { min: 0, max: 1, step: 0.05, effect: "a phrase starts this far below its first note, × 200 cents" },
  inhale: { min: 0, max: 1, step: 0.05, effect: "the breath heard before a phrase: 0 = none" },
  support: { min: 0, max: 1, step: 0.05, effect: "how long a breath lasts before the voice gets weaker and airy" },
  ending: { min: 0, max: 1, step: 0.05, effect: "how a phrase ends: 0 = cut off, 0.65 = fades away, 1 = dissolves into breath" },
  ensemble: { min: 1, max: 6, step: 1, effect: "number of singers, each with their own body, timing and tuning" },
} satisfies Record<keyof typeof VOICE_DEFAULTS, ParamMeta>;

/** score add-on id → setting it replaces */
export const VOICE_SETTING_IDS: Record<string, keyof typeof VOICE_DEFAULTS> = {
  "voice.gender": "gender",
  "voice.age": "age",
  "voice.depth": "depth",
  "voice.throat": "throat",
  "voice.larynx": "larynx",
  "voice.breath": "breath",
  "voice.firmness": "firmness",
  "voice.nasal": "nasal",
  "voice.vibrato": "vibrato",
  "voice.drift": "pitchDrift",
  "voice.glide": "glide",
  "voice.falsetto": "falsetto",
  "voice.diction": "diction",
  "voice.onset": "onset",
  "voice.scoop": "scoop",
  "voice.inhale": "inhale",
  "voice.support": "support",
  "voice.ending": "ending",
  "voice.singers": "ensemble",
};
/** what a singer can't change from note to note: the first note of a breath decides */
export const BODY_SETTINGS = ["gender", "age", "depth", "throat", "larynx", "ensemble"] as const satisfies (keyof typeof VOICE_DEFAULTS)[];
/** heard only at one end of a breath: its first note, or its last */
export const EDGE_SETTINGS = { first: ["onset", "scoop", "inhale", "support"], last: ["ending"] } as const satisfies Record<string, (keyof typeof VOICE_DEFAULTS)[]>;
/** add-on weights are 0..1: voice.singers 0 = one singer, 0.2 = two … 1 = six */
const fromWeight = (key: keyof typeof VOICE_DEFAULTS, w: number): number => (key === "ensemble" ? 1 + Math.round(5 * w) : w);

export interface VoicePreset {
  group: "solo" | "choir" | "pop" | "character";
  label: string;
  /** Korean name, for the listening page */
  ko: string;
  /** comfortable range */
  range: [string, string];
  set: Partial<typeof VOICE_DEFAULTS>;
}
export const VOICE_PRESETS = {
  clear_female: { group: "solo", label: "clear woman", ko: "맑은 여성 솔로", range: ["A3", "G5"], set: { gender: 1.0, age: 0.26, depth: 0.50, breath: 0.12, firmness: 0.46, vibrato: 0.36, vibRate: 5.5, pitchDrift: 0.08, glide: 0.28, falsetto: 0.45, diction: 0.22, ensemble: 1 } },
  clear_soprano: { group: "solo", label: "clear soprano", ko: "맑은 소프라노", range: ["C4", "A5"], set: { gender: 1.0, age: 0.24, depth: 0.5, throat: 0.8, larynx: 0.05, breath: 0.05, firmness: 0.7, vibrato: 0.42, vibRate: 5.8, pitchDrift: 0.05, glide: 0.22, falsetto: 0.48, diction: 0.18, onset: 0.40, scoop: 0.04, inhale: 0.20, support: 0.85, ending: 0.40, ensemble: 1 } },
  warm_female: { group: "solo", label: "warm alto", ko: "따뜻한 여성 (알토)", range: ["F3", "E5"], set: { gender: 0.85, age: 0.4, depth: 0.7, throat: 0.7, larynx: 0.25, breath: 0.12, firmness: 0.45, vibrato: 0.4, vibRate: 5.3, pitchDrift: 0.08, glide: 0.28, falsetto: 0.45, diction: 0.24, onset: 0.40, scoop: 0.12, inhale: 0.30, support: 0.65, ending: 0.40, ensemble: 1 } },
  powerful_female: { group: "solo", label: "strong woman", ko: "힘 있는 여성", range: ["A3", "A5"], set: { gender: 0.95, age: 0.30, depth: 0.56, throat: 0.1, larynx: 0.85, breath: 0.05, firmness: 0.85, vibrato: 0.48, vibRate: 5.8, pitchDrift: 0.06, glide: 0.22, falsetto: 0.20, diction: 0.16, onset: 0.72, scoop: 0.18, inhale: 0.55, support: 0.80, ending: 0.25, ensemble: 1 } },
  breathy_female: { group: "solo", label: "breathy, intimate woman", ko: "숨 섞인 여성", range: ["G3", "D5"], set: { gender: 1.0, age: 0.25, depth: 0.48, throat: 0.15, larynx: 0.4, breath: 0.6, firmness: 0.24, vibrato: 0.24, vibRate: 5.4, pitchDrift: 0.12, glide: 0.36, falsetto: 0.62, diction: 0.34, onset: 0.18, scoop: 0.15, inhale: 0.45, support: 0.40, ending: 0.80, ensemble: 1 } },
  husky_middle_female: { group: "solo", label: "husky middle-aged woman", ko: "허스키한 중년 여성", range: ["F3", "C5"], set: { gender: 0.88, age: 0.48, depth: 0.72, throat: 0.3, larynx: 0.35, breath: 0.42, firmness: 0.36, vibrato: 0.32, vibRate: 5.1, pitchDrift: 0.12, glide: 0.36, falsetto: 0.40, diction: 0.32, onset: 0.35, scoop: 0.25, inhale: 0.45, support: 0.40, ending: 0.60, ensemble: 1 } },
  clear_male: { group: "solo", label: "clear tenor", ko: "맑은 테너", range: ["C3", "A4"], set: { gender: 0.10, age: 0.26, depth: 0.46, throat: 0.2, larynx: 0.35, breath: 0.08, firmness: 0.56, vibrato: 0.36, vibRate: 5.5, pitchDrift: 0.07, glide: 0.26, falsetto: 0.40, diction: 0.20, onset: 0.45, scoop: 0.08, inhale: 0.28, support: 0.65, ending: 0.30, ensemble: 1 } },
  warm_male: { group: "solo", label: "warm baritone", ko: "따뜻한 바리톤", range: ["G2", "E4"], set: { gender: 0.00, age: 0.35, depth: 0.68, throat: 0.85, larynx: 0.05, breath: 0.14, firmness: 0.48, vibrato: 0.34, vibRate: 5.2, pitchDrift: 0.08, glide: 0.30, falsetto: 0.42, diction: 0.24, onset: 0.42, scoop: 0.08, inhale: 0.25, support: 0.80, ending: 0.45, ensemble: 1 } },
  husky_male: { group: "solo", label: "husky man", ko: "허스키한 남성", range: ["A2", "F4"], set: { gender: 0.05, age: 0.42, depth: 0.6, throat: 0.15, larynx: 0.35, breath: 0.42, firmness: 0.36, vibrato: 0.2, vibRate: 5.2, pitchDrift: 0.12, glide: 0.32, falsetto: 0.45, diction: 0.3, onset: 0.35, scoop: 0.22, inhale: 0.42, support: 0.45, ending: 0.60, ensemble: 1 } },
  neutral: { group: "solo", label: "between man and woman", ko: "중성적인 목소리", range: ["C3", "C5"], set: { gender: 0.5, age: 0.25, depth: 0.5, throat: 0.35, larynx: 0.45, breath: 0.12, firmness: 0.46, vibrato: 0.3, vibRate: 5.5, pitchDrift: 0.08, glide: 0.26, falsetto: 0.45, diction: 0.22, ensemble: 1 } },
  choir_soprano: { group: "choir", label: "soprano choir", ko: "소프라노 합창", range: ["C4", "A5"], set: { gender: 1.0, age: 0.24, depth: 0.42, breath: 0.12, firmness: 0.48, vibrato: 0.28, vibRate: 5.6, pitchDrift: 0.14, glide: 0.28, falsetto: 0.45, diction: 0.28, onset: 0.40, scoop: 0.03, inhale: 0.15, support: 0.95, ending: 0.40, ensemble: 4 } },
  choir_alto: { group: "choir", label: "alto choir", ko: "알토 합창", range: ["G3", "E5"], set: { gender: 0.85, age: 0.34, depth: 0.68, breath: 0.14, firmness: 0.42, vibrato: 0.26, vibRate: 5.3, pitchDrift: 0.14, glide: 0.30, falsetto: 0.50, diction: 0.30, onset: 0.40, scoop: 0.03, inhale: 0.15, support: 0.95, ending: 0.40, ensemble: 4 } },
  choir_tenor: { group: "choir", label: "tenor choir", ko: "테너 합창", range: ["C3", "A4"], set: { gender: 0.10, age: 0.28, depth: 0.44, breath: 0.10, firmness: 0.54, vibrato: 0.28, vibRate: 5.4, pitchDrift: 0.14, glide: 0.26, falsetto: 0.42, diction: 0.26, onset: 0.40, scoop: 0.03, inhale: 0.15, support: 0.95, ending: 0.40, ensemble: 4 } },
  choir_bass: { group: "choir", label: "bass choir", ko: "베이스 합창", range: ["F2", "D4"], set: { gender: 0.00, age: 0.36, depth: 0.78, breath: 0.12, firmness: 0.50, vibrato: 0.22, vibRate: 5.0, pitchDrift: 0.14, glide: 0.30, falsetto: 0.35, diction: 0.30, onset: 0.40, scoop: 0.03, inhale: 0.15, support: 0.95, ending: 0.40, ensemble: 4 } },
  choir_kids: { group: "choir", label: "children's choir", ko: "어린이 합창", range: ["B3", "F5"], set: { gender: 0.60, age: 0.10, depth: 0.45, breath: 0.16, firmness: 0.38, vibrato: 0.06, vibRate: 5.8, pitchDrift: 0.22, glide: 0.22, falsetto: 0.55, diction: 0.20, onset: 0.45, scoop: 0.06, inhale: 0.20, support: 0.80, ending: 0.30, ensemble: 4 } },
  kpop_girl_clear: { group: "pop", label: "bright K-pop girl", ko: "걸그룹 메인보컬", range: ["A3", "G5"], set: { gender: 1.0, age: 0.16, depth: 0.30, throat: 0.1, larynx: 0.95, breath: 0.10, firmness: 0.62, vibrato: 0.16, vibRate: 5.8, pitchDrift: 0.04, glide: 0.16, falsetto: 0.36, diction: 0.10, onset: 0.62, scoop: 0.10, inhale: 0.35, support: 0.65, ending: 0.30, ensemble: 1 } },
  kpop_girl_dreamy: { group: "pop", label: "airy, dreamy K-pop girl", ko: "몽환·음색 보컬 (여)", range: ["G3", "E5"], set: { gender: 1.0, age: 0.16, depth: 0.36, throat: 0.85, larynx: 0.65, breath: 0.42, firmness: 0.26, vibrato: 0.10, vibRate: 5.4, pitchDrift: 0.05, glide: 0.30, falsetto: 0.64, diction: 0.22, onset: 0.20, scoop: 0.12, inhale: 0.45, support: 0.45, ending: 0.75, ensemble: 1 } },
  kpop_boy_tenor: { group: "pop", label: "bright K-pop boy", ko: "보이그룹 메인보컬", range: ["C3", "A4"], set: { gender: 0.18, age: 0.17, depth: 0.32, throat: 0.3, larynx: 0.85, breath: 0.09, firmness: 0.62, vibrato: 0.18, vibRate: 5.7, pitchDrift: 0.04, glide: 0.16, falsetto: 0.38, diction: 0.10, onset: 0.60, scoop: 0.12, inhale: 0.35, support: 0.65, ending: 0.30, ensemble: 1 } },
  kpop_boy_soft: { group: "pop", label: "soft, sweet K-pop boy", ko: "감성 미성 보컬 (남)", range: ["B2", "G4"], set: { gender: 0.24, age: 0.16, depth: 0.38, throat: 0.7, larynx: 0.85, breath: 0.4, firmness: 0.26, vibrato: 0.14, vibRate: 5.4, pitchDrift: 0.05, glide: 0.28, falsetto: 0.60, diction: 0.20, onset: 0.22, scoop: 0.15, inhale: 0.45, support: 0.45, ending: 0.75, ensemble: 1 } },
  kid_kindergarten: { group: "character", label: "child of 6", ko: "어린이 · 유치원 (6세)", range: ["C4", "G5"], set: { gender: 0.58, age: 0.06, depth: 0.34, breath: 0.14, firmness: 0.32, vibrato: 0.04, vibRate: 6.0, pitchDrift: 0.12, glide: 0.22, falsetto: 0.55, diction: 0.22, onset: 0.55, scoop: 0.18, inhale: 0.40, support: 0.25, ending: 0.20, ensemble: 1 } },
  kid_elementary: { group: "character", label: "child of 11", ko: "어린이 · 초등 (11세)", range: ["A3", "F5"], set: { gender: 0.62, age: 0.11, depth: 0.42, throat: 0.65, larynx: 0.5, breath: 0.14, firmness: 0.42, vibrato: 0.08, vibRate: 5.8, pitchDrift: 0.14, glide: 0.20, falsetto: 0.50, diction: 0.16, onset: 0.50, scoop: 0.15, inhale: 0.38, support: 0.35, ending: 0.25, ensemble: 1 } },
  child_sprite: { group: "character", label: "small child or sprite", ko: "어린이 / 정령", range: ["B3", "F5"], set: { gender: 0.65, age: 0.09, depth: 0.38, throat: 0.5, larynx: 0.75, breath: 0.3, firmness: 0.35, vibrato: 0.05, vibRate: 5.8, pitchDrift: 0.20, glide: 0.20, falsetto: 0.55, diction: 0.18, onset: 0.35, scoop: 0.10, inhale: 0.30, support: 0.40, ending: 0.60, ensemble: 1 } },
  elder_female: { group: "character", label: "old woman", ko: "할머니", range: ["F3", "C5"], set: { gender: 0.85, age: 0.78, depth: 0.62, breath: 0.32, firmness: 0.30, vibrato: 0.42, vibRate: 4.7, pitchDrift: 0.35, glide: 0.42, falsetto: 0.55, diction: 0.45, onset: 0.38, scoop: 0.30, inhale: 0.40, support: 0.25, ending: 0.50, ensemble: 1 } },
  elder_male: { group: "character", label: "old man", ko: "할아버지", range: ["A2", "D4"], set: { gender: 0.08, age: 0.80, depth: 0.72, breath: 0.30, firmness: 0.32, vibrato: 0.38, vibRate: 4.5, pitchDrift: 0.35, glide: 0.42, falsetto: 0.45, diction: 0.45, onset: 0.38, scoop: 0.30, inhale: 0.42, support: 0.25, ending: 0.50, ensemble: 1 } },
} satisfies Record<string, VoicePreset>;
export type VoicePresetName = keyof typeof VOICE_PRESETS;
export const VOICE_PRESET_NAMES = Object.keys(VOICE_PRESETS) as [VoicePresetName, ...VoicePresetName[]];

/** the settings of a preset with the score's add-ons on top */
export function voiceSettings(preset?: string, addons?: Record<string, number>): VoiceSettings {
  const s: Record<string, number> = { ...VOICE_DEFAULTS, ...(VOICE_PRESETS as Record<string, VoicePreset>)[preset ?? "clear_female"]?.set };
  for (const [id, key] of Object.entries(VOICE_SETTING_IDS)) if (addons?.[id] !== undefined) s[key] = fromWeight(key, addons[id]);
  return s as VoiceSettings;
}

/** What the singer does before a phrase: breathe in if there is time, more for a long, loud phrase; faster (louder) if time is short. */
export const voiceBreathIn: NonNullable<InstrumentDef["breathIn"]> = (q) => {
  const s = voiceSettings(q.voice, q.addons);
  // a tone that begins with breath needs that breath before the beat
  const own = q.bare ? AIR_FIRST * clamp(1 - 2 * s.onset, 0, 1) : 0;
  const lead = Math.min(Math.max(0, q.gapSec), own);
  const room = q.gapSec - own - 0.04 - (q.first ? 0 : 0.14);
  if (s.inhale <= 0 || room < 0.2) return { lead, inhale: 0, flow: 0 };
  const volume = (0.35 + 0.65 * Math.min(1, q.phraseSec / 5)) * (0.6 + 0.55 * q.vel);
  const inhale = Math.min(0.24 + 0.4 * volume, 0.9 * room);
  return { lead: lead + 0.04 + inhale, inhale, flow: clamp((volume / inhale) * 0.6, 0.45, 1.6) };
};

interface Mouth {
  vowels: Record<string, VowelTarget>;
  vowelAt: (vowel: string, f0: number) => VowelTarget;
}
/** the mouth opens with the pitch in steps of 3 semitones from here (in between it is interpolated) */
const OPEN_FROM = 220;
const mouths = new Map<string, Mouth>();
/** the vowels of one mouth (worked out once per body) */
function mouthOf(N: number, epiN: number, epiAreaCm2: number, body: TractBody): Mouth {
  const key = JSON.stringify([N, epiN, epiAreaCm2, body]);
  let m = mouths.get(key);
  if (m) return m;
  const dx = C / 88200;
  const poseOf = (t: VowelTarget): Pose => [t.jaw, t.tongueFront, t.tongueHigh, t.lipRound];
  const same = body.throat === 0 && body.throatWide === 1 && body.mouthWide === 1;
  /** the vowel with its lowest resonance at `floor` Hz or higher */
  const fit = (name: string, floor: number): VowelTarget => {
    const t = VOWEL_TARGETS[name];
    if (name === "m") return t;
    const goal = resonancesOf(poseOf(t), N, epiN, epiAreaCm2, dx);
    if (floor <= goal[0] && floor > 0) return vowels[name];
    if (floor <= 0 && same) return t;
    const from = floor > 0 ? vowels[name] : t;
    // (a mouth that opens for the pitch also needs less breath)
    const effort = floor > 0 ? 1 + (t.effort - 1) * Math.max(0, 1 - Math.log2(floor / goal[0])) : t.effort;
    const [jaw, tongueFront, tongueHigh, lipRound] = fitVowel(poseOf(from), [Math.max(goal[0], floor), goal[1]], N, epiN, epiAreaCm2, body, dx);
    return { ...t, jaw, tongueFront, tongueHigh, lipRound, effort };
  };
  const vowels: Record<string, VowelTarget> = {};
  for (const name of Object.keys(VOWEL_TARGETS)) vowels[name] = fit(name, 0);
  const opened = new Map<string, VowelTarget>();
  const at = (name: string, step: number): VowelTarget => {
    if (step <= 0) return vowels[name];
    let t = opened.get(name + step);
    if (!t) opened.set(name + step, (t = fit(name, OPEN_FROM * Math.pow(2, step / 4))));
    return t;
  };
  const vowelAt = (vowel: string, f0: number): VowelTarget => {
    const name = vowels[vowel] ? vowel : "a";
    const s = clamp(4 * Math.log2(f0 / OPEN_FROM), 0, 8);
    const k = Math.floor(s);
    const a = at(name, k);
    if (s === k) return a;
    const b = at(name, k + 1);
    if (a === b) return a;
    const mix = (x: number, y: number) => x + (y - x) * (s - k);
    return { jaw: mix(a.jaw, b.jaw), tongueFront: mix(a.tongueFront, b.tongueFront), tongueHigh: mix(a.tongueHigh, b.tongueHigh), lipRound: mix(a.lipRound, b.lipRound), velum: a.velum, effort: mix(a.effort, b.effort) };
  };
  mouths.set(key, (m = { vowels, vowelAt }));
  return m;
}

/** Settings → the sizes of the body; safe over the whole range of every setting. */
export function voiceParams(s: VoiceSettings): VoiceParams {
  const g = clamp(s.gender, 0, 1);
  const age = clamp(s.age, 0.05, 0.85);
  const years = age * 100;
  const grown = smooth(years, 5, 18); // 0 = kindergarten child (5y), 1 = adult
  const old = smooth(years, 55, 85); // 0 = young/middle, 1 = elder
  const depth = clamp(s.depth, 0, 1);
  const throat = clamp(s.throat, 0, 1) - 0.5;
  const larynx = clamp(s.larynx, 0, 1) - 0.5;
  const breath = clamp(s.breath, 0, 1);
  const firm = clamp(s.firmness, 0, 1);
  const nasal = clamp(s.nasal, 0, 1);
  const vib = clamp(s.vibrato, 0, 1);
  const vibRate = clamp(s.vibRate, 3.5, 7.5);
  const drift = clamp(s.pitchDrift, 0, 1);
  const glide = clamp(s.glide, 0, 1);
  const falsetto = clamp(s.falsetto, 0, 1);
  const diction = clamp(s.diction, 0, 1);
  const husky = smooth(years, 35, 55) * smooth(breath, 0.25, 0.65);

  const body = (child: number, man: number, woman: number) => lerp(child, lerp(man, woman, g), grown);

  // Tract length in sections (dx ≈ 3.97 mm) scaled by age, gender, and depth (±11%)
  const baseN = body(28, 43, 37) * (1 + 0.02 * smooth(years, 20, 60)) * (1 + 0.22 * (depth - 0.5));
  // the larynx rises and sinks by some 2 cm between the extremes of singing (order of magnitude; design)
  const N = Math.round(clamp(baseN * (1 - 0.13 * larynx), 26, 54));
  const sizeScale = N / 37;

  // Fixed per-speaker epilarynx (shared across ALL vowels!)
  const epiN = Math.round(clamp(N * 0.165, 4, 9));
  // Higher firmness slightly narrows the epilarynx for cleaner singer's ring (never per vowel)
  const epiFirm = 1 - 0.26 * (firm - 0.45);
  const epiAreaCm2 = clamp(body(0.44, 0.72, 0.62) * (1 + 0.08 * (depth - 0.5)) * epiFirm * (1 - 0.35 * larynx), 0.3, 1.05);

  // Closed-end piriform fossae side branch coupled right after the epilarynx
  const pfN = Math.round(clamp(Math.round(5 * sizeScale), 3, 8));
  const pfAreaCm2 = clamp(body(0.80, 1.65, 1.35) * (1 + 0.12 * (depth - 0.5)) * (1 - 0.5 * larynx), 0.6, 2.4);

  const tractBody = { throat: 0.15 * throat, throatWide: Math.pow(2, 1.2 * throat - 0.7 * larynx), mouthWide: Math.pow(2, -0.9 * throat) };
  const velumJ = Math.min(N - 6, Math.max(epiN + 2, Math.round(N * placeIn(tractBody, 0.44))));

  // Subglottal trachea area scales with body size squared
  const subScale = clamp(sizeScale * sizeScale, 0.55, 1.45);
  const subLen = Math.round(clamp(34 * sizeScale, 24, 42));
  const subBase = [5.0, 4.0, 3.2, 2.6, 2.2, 2.0];
  const subAreasCm2 = Array.from({ length: subLen }, (_, k) => (k < subBase.length ? subBase[k] : 1.8) * subScale);

  // Vocal fold geometry (child anchored at 5y so kindergarten & elementary separate cleanly)
  const L0 = body(6.2, 15.8, 10.5) * 1e-3;
  const T0 = body(2.0, 5.1, 3.2) * 1e-3;
  const fNat = body(325, 118, 210);
  const fRef = body(410, 165, 330);
  const kFold = Math.sqrt(L0 / 10.5e-3);

  // Lung pressure (weakens slightly with age)
  const weak = 1 - 0.18 * old;
  const ps = [375 * weak, 810 * weak, 1540 * weak];

  // Glottal pulse shape: controlled by breath, firmness, and natural child softness (NEVER by vowel!)
  const fOff = firm - 0.45;
  const bOff = breath - 0.15;
  const kid = 1 - grown; // 1 = young child, 0 = adult
  const oq = [
    clamp(0.81 + 0.11 * bOff - 0.08 * fOff + 0.05 * kid, 0.48, 0.93),
    clamp(0.69 + 0.12 * bOff - 0.10 * fOff + 0.06 * kid, 0.44, 0.90),
    clamp(0.59 + 0.11 * bOff - 0.10 * fOff + 0.06 * kid, 0.40, 0.86),
  ];
  const skew = [
    clamp(0.19 - 0.12 * bOff + 0.16 * fOff - 0.08 * kid, 0.05, 0.72),
    clamp(0.35 - 0.14 * bOff + 0.20 * fOff - 0.10 * kid, 0.08, 0.74),
    clamp(0.49 - 0.14 * bOff + 0.18 * fOff - 0.10 * kid, 0.12, 0.76),
  ];
  const returnSmooth = [
    clamp(0.175 + 0.075 * bOff - 0.065 * fOff + 0.030 * kid, 0.04, 0.28),
    clamp(0.132 + 0.065 * bOff - 0.055 * fOff + 0.035 * kid, 0.035, 0.26),
    clamp(0.102 + 0.055 * bOff - 0.045 * fOff + 0.035 * kid, 0.03, 0.24),
  ];
  const chinkRest = [
    Math.max(0.02e-3, (0.38e-3 + 0.10e-3 * old) * kFold),
    Math.max(0.01e-3, (0.20e-3 + 0.08e-3 * old) * kFold),
    Math.max(0.0, (0.06e-3 + 0.05e-3 * old) * kFold),
  ];

  // Register transition (chest → head)
  const headF = body(480, 330, 520) * Math.pow(2, 2.0 * (0.45 - falsetto));

  // Diction controls articulator speeds (0 = crisp fast, 1 = soft slow)
  const artSpeedScale = lerp(1.28, 0.58, diction);

  return {
    N,
    epiN,
    epiAreaCm2,
    pfN,
    pfAreaCm2,
    velumJ,
    nostrilCm2: 0.7 * Math.sqrt(sizeScale),
    velumRestCm2: nasal * 0.55, // resting velum opening for nasal voice (cm²)
    loss0: 0.0021 + 0.00015 * g,
    loss1: 0.00078 + 0.00004 * g,
    lossHf: 0.052 * (37 / N),
    subAreasCm2,
    L0,
    T0,
    fNat,
    fRef,
    xmax800: 1.05e-3 * kFold,
    chinkLen: body(3.0, 2.8, 3.8) * 1e-3,
    ps,
    psExp: 0.55,
    oq,
    skew,
    returnSmooth,
    chinkRest,
    breath,
    headF,
    headOqAdd: (0.04 + 0.05 * falsetto) * (1 - 0.35 * firm),
    headSkewDrop: (0.08 + 0.10 * falsetto) * (1 - 0.45 * firm),
    reC: lerp(1280, 740, Math.pow(breath, 0.85)) * (1 - 0.16 * kid),
    noiseGain: lerp(1.1, 10.2, Math.pow(breath, 1.35)) * (1 + 0.22 * kid),
    noiseHz: lerp(3000, 4800, breath) * (1 + 0.08 * kid),
    vibratoDepthCents: vib * 60,
    vibratoRate: vibRate,
    vibratoDelay: lerp(0.36, 0.15, vib),
    onset: clamp(s.onset, 0, 1),
    scoopCents: 200 * clamp(s.scoop, 0, 1),
    inhale: clamp(s.inhale, 0, 1),
    // seconds of normal singing in one breath, and how much is felt when it runs out
    breathSec: lerp(3.5, 11, clamp(s.support, 0, 1)) * (1 - 0.35 * breath) * lerp(0.6, 1, grown),
    tires: 1 - clamp(s.support, 0, 1) ** 3,
    ending: clamp(s.ending, 0, 1),
    flutter: 1.8 + 6.5 * drift + 5.5 * old + 2.0 * husky,
    jitter: 0.00018 + 0.00045 * drift + 0.0018 * old + 0.0005 * husky,
    shimmer: 0.0025 + 0.005 * drift + 0.018 * old + 0.007 * husky,
    tremor: 0.0095 * old,
    missCents: drift * 35,
    psDrift: 0.026 + 0.018 * old + 0.012 * drift,
    psDriftHz: 1.5,
    tractDrift: 0.022 + 0.010 * old,
    glide,
    artSpeedScale,
    body: tractBody,
    // (fitted for normal firmness: a change of firmness within a breath does not move the mouth)
    ...mouthOf(N, epiN, clamp(body(0.44, 0.72, 0.62) * (1 - 0.35 * larynx), 0.3, 1.05), tractBody),
  };
}

/** middle of a body's singing range, midi: where its level is set */
const middleOf = (p: VoiceParams): number => Math.round(72 + 12 * Math.log2(p.fRef / 440));
/**
 * A voice gets about 0.9 dB louder per semitone at the same effort. Half of that stays; the rest is evened out note by note, as
 * the other instruments are calibrated per register, so a low line is not lost in a mix.
 */
const EVEN_DB = 0.45;

/** the level: a fairly loud "a" in the middle of this body's range has rms 1 */
function levelOf(p: VoiceParams): number {
  const midi = middleOf(p);
  const x = renderPhrase({ ...p, missCents: 0, vibratoDepthCents: 0 }, [{ syl: "a", midi, dur: 0.6, vel: 0.7 }], { seed: 1 });
  let a = 0;
  const n = Math.round(0.6 * 44100);
  for (let i = 0; i < n; i++) a += x[i] * x[i];
  return 1 / Math.max(1e-12, Math.sqrt(a / n));
}

export function voiceSpec(set: VoiceSettings): ModelSpec {
  const solo = voiceParams(set);
  const players = Math.round(clamp(set.ensemble, 1, 6));
  let level = 0;
  return {
    name: "voice",
    family: "voice",
    mono: true,
    source: () => ({ ratio: [1], db: [0] }),
    phase: { rule: "random", align: () => 0 },
    ownLevel: true,
    physical: (n, io) => {
      const seed = Math.floor(io.rng() * 4294967296);
      let p = solo;
      let person = (x: VoiceSettings): VoiceSettings => x;
      if (players > 1) {
        // every singer of a choir has a slightly different body
        const r = mulberry32(seed);
        const near = (x: number, d: number) => x + (r() * 2 - 1) * d;
        const own = { depth: near(0, 0.06), vibRate: near(0, 0.35), breath: near(0, 0.03) };
        person = (x) => ({ ...x, depth: x.depth + own.depth, vibRate: x.vibRate + own.vibRate, breath: x.breath + own.breath });
        p = voiceParams(person(set));
      }
      // a note with settings of its own: the same body, sung another way
      const body = Object.fromEntries(BODY_SETTINGS.map((k) => [k, set[k]]));
      const made = new Map<string, VoiceParams | undefined>([[JSON.stringify(set), undefined]]);
      const ownOf = (addons?: Record<string, number>): VoiceParams | undefined => {
        if (!addons) return undefined;
        const s = { ...set, ...voiceSettings(n.voice, addons), ...body };
        const key = JSON.stringify(s);
        if (!made.has(key)) made.set(key, voiceParams(person(s)));
        return made.get(key);
      };
      const segs = n.segs ?? [{ t: 0, midi: n.midi, vowel: n.vowel }];
      const notes = segs.map((s, k): SungInput => ({
        midi: s.midi,
        dur: (k + 1 < segs.length ? segs[k + 1].t : n.dur) - s.t,
        vel: s.vel ?? n.vel,
        syl: s.vowel,
        slide: s.slide,
        bend: s.bend,
        held: s.held,
        own: ownOf(s.addons),
        vibrato: s.vibrato && { depth: s.vibrato.depth, rate: s.vibrato.rate, delay: s.vibrato.delay },
      }));
      const v = n.scoreVibrato;
      const x = renderPhrase(p, notes, {
        seed,
        leadIn: segs[0].t,
        breath: segs[0].breath,
        attackScale: n.attackScale,
        // the tuning of this singer inside a choir
        pitchOffsetCents: 1200 * Math.log2(n.f0 / (440 * Math.pow(2, (n.midi - 69) / 12))),
        vibrato: v && { depth: v.depth, rate: v.rate, delay: v.delay },
        velAt: n.velAt,
        gainAt: io.gainAt,
        centsAt: io.centsAt,
      });
      level ||= levelOf(solo);
      const mid = middleOf(solo);
      const move = 0.06 * 44100;
      const db = segs.map((s) => -EVEN_DB * (s.midi - mid));
      for (let i = 0, k = 0; i < x.length; i++) {
        while (k + 1 < segs.length && i >= segs[k + 1].t * 44100) k++;
        const u = k ? Math.min(1, (i - segs[k].t * 44100) / move) : 1;
        const d = k ? db[k - 1] + (db[k] - db[k - 1]) * (0.5 - 0.5 * Math.cos(Math.PI * u)) : db[0];
        x[i] *= level * Math.pow(10, d / 20);
      }
      return x;
    },
    addons: [],
    builtIn: Object.keys(VOICE_SETTING_IDS),
    techniques: {},
    ...(players > 1 ? { ensemble: { players, detuneCents: 12, spreadSec: 0.022, width: 0.55 } } : {}),
  };
}

export const VOICE_PHYS: InstrumentModel<VoiceSettings> = {
  name: "voice",
  family: "voice",
  params: VOICE_DEFAULTS as VoiceSettings,
  meta: META as InstrumentModel<VoiceSettings>["meta"],
  build: voiceSpec,
  variant: (ctx) => voiceSettings(ctx.voice, ctx.addons),
};

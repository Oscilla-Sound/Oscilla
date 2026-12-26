/**
 * What a singer's mouth does for each sound: vowels as positions of jaw, tongue and lips, consonants and finals (받침) as a
 * closure made by one organ (lips, tongue tip, tongue back). physical/voice.ts plays them; physical/tract.ts turns them into a tube.
 *
 * Design values. Places of articulation, closure lengths, voice onset times (plain / tense / aspirated Korean stops) and noise
 * corners follow the general phonetics literature (Stevens, "Acoustic Phonetics", 1998; Lisker & Abramson 1964 for voice onset
 * time) and were adjusted by ear. No numbers measured from recordings are used.
 */

export type Organ = "lip" | "tip" | "dors";
/** jaw 0 closed … 1 open; tongueFront 0 back … 1 front; tongueHigh 0 low … 1 against the palate; lipRound 0 spread … 1 rounded */
export interface VowelTarget {
  jaw: number;
  tongueFront: number;
  tongueHigh: number;
  lipRound: number;
  velum: number;
  /** × lung pressure: a narrow mouth lets less sound out, and a singer gives it more breath */
  effort: number;
}
export interface Consonant {
  /** what closes the mouth; absent = no closure (h, w, y) */
  organ?: Organ;
  /** where along the tube, 0 = folds … 1 = lips, and how much of its length is narrowed */
  place?: number;
  width?: number;
  /** ms from the start of the vowel: begins to close, closed, begins to open, open */
  closeMs: [number, number, number, number];
  /** ms from the start of the vowel until the folds vibrate again (aspiration) */
  votMs?: number;
  /** narrowest opening of a hiss, and of the jet, cm² */
  floorCm2?: number;
  slitCm2?: number;
  /** how far the folds keep vibrating, and stand apart, during the closure */
  voicing: number;
  spread: number;
  nasal: number;
  noise: number;
  noiseHz?: number;
  /** a glide starts from this vowel (w, y) */
  glide?: string;
  isStop?: boolean;
  isTense?: boolean;
  /** × the time the organ needs to come and go (a tap is thrown, not placed), and × how far it pulls the tongue body along */
  swing?: number;
  pull?: number;
  /** where the tongue body goes meanwhile: front, high, how strongly (default by place) */
  body?: [number, number, number];
  /** between two voiced sounds this one is sung instead (plain stops, h) */
  between?: Consonant;
  isAffricate?: boolean;
  isNasal?: boolean;
  isLateral?: boolean;
  lateralAreaCm2?: number;
}
export interface Coda {
  organ: Organ;
  place: number;
  width: number;
  durMs: number;
  body?: [number, number, number];
  nasal: number;
  isNasal?: boolean;
  isLateral?: boolean;
  isUnreleasedStop?: boolean;
  lateralAreaCm2?: number;
}

export const VOWEL_TARGETS: Record<string, VowelTarget> = {
  a: { jaw: 0.92, tongueFront: 0.14, tongueHigh: 0.78, lipRound: 0.02, velum: 0.0, effort: 1 },
  eo: { jaw: 0.42, tongueFront: 0.15, tongueHigh: 0.86, lipRound: 0.5, velum: 0.0, effort: 1.12 },
  ae: { jaw: 0.72, tongueFront: 0.85, tongueHigh: 0.68, lipRound: 0, velum: 0.0, effort: 1.08 },
  e: { jaw: 0.46, tongueFront: 0.89, tongueHigh: 0.83, lipRound: 0.02, velum: 0.0, effort: 1.2 },
  i: { jaw: 0.02, tongueFront: 0.94, tongueHigh: 1, lipRound: 0, velum: 0.0, effort: 1.4 },
  o: { jaw: 0.5, tongueFront: 0.02, tongueHigh: 0.96, lipRound: 0.86, velum: 0.0, effort: 1.25 },
  // the open o of English (on, all, long)
  aw: { jaw: 0.75, tongueFront: 0.02, tongueHigh: 0.96, lipRound: 0.8, velum: 0.0, effort: 1.25 },
  u: { jaw: 0.02, tongueFront: 0.3, tongueHigh: 1, lipRound: 0.95, velum: 0.0, effort: 1.4 },
  eu: { jaw: 0.1, tongueFront: 0.25, tongueHigh: 1, lipRound: 0.2, velum: 0.0, effort: 1.4 },
  m: { jaw: 0.02, tongueFront: 0.50, tongueHigh: 0.35, lipRound: 0.35, velum: 1.0, effort: 1 },
};

/** Times are ms from the start of the vowel (negative = before it). */
export const CONSONANTS: Record<string, Consonant> = {
  b:  { organ: "lip",  place: 0.98, width: 0.055, closeMs: [-62, -40, -8, 18], slitCm2: 0.008, voicing: 0.45, spread: 0.32, nasal: 0.0, noise: 1.4, noiseHz: 1600, isStop: true },
  d:  { organ: "tip",  place: 0.88, width: 0.070, closeMs: [-62, -40, -8, 18], slitCm2: 0.008, voicing: 0.45, spread: 0.32, nasal: 0.0, noise: 1.0, noiseHz: 3800, isStop: true },
  g:  { organ: "dors", place: 0.58, width: 0.080, closeMs: [-62, -40, -8, 18], slitCm2: 0.008, voicing: 0.45, spread: 0.32, nasal: 0.0, noise: 1.9, noiseHz: 2100, isStop: true },
  p:  { organ: "lip",  place: 0.98, width: 0.055, closeMs: [-110, -72, -14, 10], votMs: 80, slitCm2: 0.008, voicing: 0.0, spread: 0.95, nasal: 0.0, noise: 0.8, noiseHz: 1800, isStop: true },
  t:  { organ: "tip",  place: 0.88, width: 0.070, closeMs: [-110, -72, -14, 10], votMs: 74, slitCm2: 0.008, voicing: 0.0, spread: 0.95, nasal: 0.0, noise: 0.95, noiseHz: 4200, isStop: true },
  k:  { organ: "dors", place: 0.58, width: 0.080, closeMs: [-110, -72, -14, 10], votMs: 74, slitCm2: 0.008, voicing: 0.0, spread: 0.95, nasal: 0.0, noise: 1.0, noiseHz: 2400, isStop: true },
  pp: { organ: "lip",  place: 0.98, width: 0.055, closeMs: [-150, -112, -10, 12], votMs: 12, slitCm2: 0.008, voicing: 0.0, spread: 0.3, nasal: 0.0, noise: 1.8, noiseHz: 1700, isStop: true, isTense: true },
  tt: { organ: "tip",  place: 0.88, width: 0.070, closeMs: [-150, -112, -10, 12], votMs: 12, slitCm2: 0.008, voicing: 0.0, spread: 0.4, nasal: 0.0, noise: 2.2, noiseHz: 4000, isStop: true, isTense: true },
  kk: { organ: "dors", place: 0.58, width: 0.080, closeMs: [-150, -112, -10, 12], votMs: 16, slitCm2: 0.008, voicing: 0.0, spread: 0.3, nasal: 0.0, noise: 2.2, noiseHz: 2300, isStop: true, isTense: true },
  j:  { organ: "tip",  place: 0.83, width: 0.080, closeMs: [-72, -46, -22, 18], slitCm2: 0.016, voicing: 0.35, spread: 0.32, nasal: 0.0, noise: 1.5, noiseHz: 3700, isStop: true, isAffricate: true },
  ch: { organ: "tip",  place: 0.83, width: 0.080, closeMs: [-112, -76, -30, 12], votMs: 70, slitCm2: 0.014, voicing: 0.0, spread: 0.95, nasal: 0.0, noise: 0.7, noiseHz: 3800, isStop: true, isAffricate: true },
  jj: { organ: "tip",  place: 0.83, width: 0.080, closeMs: [-150, -112, -20, 14], votMs: 24, slitCm2: 0.012, voicing: 0.0, spread: 0.3, nasal: 0.0, noise: 1.2, noiseHz: 3900, isStop: true, isAffricate: true, isTense: true },
  s:  { votMs: 40, floorCm2: 0.075, organ: "tip",  place: 0.94, width: 0.045, closeMs: [-100, -66, -16, 12], slitCm2: 0.075, voicing: 0.0, spread: 0.85, nasal: 0.0, noise: 0.72, noiseHz: 8500, isStop: false },
  ss: { floorCm2: 0.062, organ: "tip",  place: 0.94, width: 0.045, closeMs: [-150, -110, -8, 12], slitCm2: 0.062, voicing: 0.0, spread: 0.85, nasal: 0.0, noise: 0.84, noiseHz: 9000, isStop: false, isTense: true },
  z:  { floorCm2: 0.07, organ: "tip",  place: 0.94, width: 0.045, closeMs: [-110, -75, -20, 15], slitCm2: 0.070, voicing: 0.70, spread: 0.28, nasal: 0.0, noise: 1.05, noiseHz: 4800, isStop: false },
  sh: { floorCm2: 0.11, organ: "tip",  place: 0.82, width: 0.090, closeMs: [-95, -62, -16, 14], slitCm2: 0.11, voicing: 0.0, spread: 0.85, nasal: 0.0, noise: 0.85, noiseHz: 3600, isStop: false },
  f:  { floorCm2: 0.09, organ: "lip",  place: 0.97, width: 0.055, closeMs: [-120, -85, -22, 14], slitCm2: 0.09, voicing: 0.0, spread: 0.80, nasal: 0.0, noise: 0.60, noiseHz: 4600, isStop: false },
  v:  { floorCm2: 0.08, organ: "lip",  place: 0.97, width: 0.055, closeMs: [-100, -68, -18, 16], slitCm2: 0.08, voicing: 0.72, spread: 0.22, nasal: 0.0, noise: 0.78, noiseHz: 4200, isStop: false },
  h:  { place: 0.0, width: 0.0, closeMs: [-105, -70, -24, 10], voicing: 0.12, spread: 0.5, nasal: 0.0, noise: 0.0, noiseHz: 3000, isStop: false },
  l:  { organ: "tip",  place: 0.87, width: 0.070, closeMs: [-115, -75, -18, 28], voicing: 1.0, spread: 0.0, nasal: 0.0, noise: 0.0, noiseHz: 2500, isLateral: true, lateralAreaCm2: 0.22 },
  r:  { swing: 0.55, pull: 0.5, floorCm2: 0.05, organ: "tip",  place: 0.78, width: 0.050, body: [0.66, 0.74, 0.75], closeMs: [-46, -24, -14, 10], slitCm2: 0.012, voicing: 1.0, spread: 0.0, nasal: 0.0, noise: 0.0, noiseHz: 2500, isStop: false },
  m:  { organ: "lip",  place: 0.98, width: 0.055, closeMs: [-115, -80, -14, 24], slitCm2: 0.010, voicing: 1.0, spread: 0.0, nasal: 1.0, noise: 0.0, noiseHz: 2000, isNasal: true },
  n:  { organ: "tip",  place: 0.87, width: 0.070, closeMs: [-110, -75, -14, 24], slitCm2: 0.010, voicing: 1.0, spread: 0.0, nasal: 1.0, noise: 0.0, noiseHz: 2000, isNasal: true },
  w:  { glide: "u", closeMs: [-110, -70, -25, 38], voicing: 1.0, spread: 0.0, nasal: 0.0, noise: 0.0, noiseHz: 2000 },
  y:  { glide: "i", closeMs: [-110, -70, -25, 38], voicing: 1.0, spread: 0.0, nasal: 0.0, noise: 0.0, noiseHz: 2000 },
};

/**
 * Korean plain stops between voiced sounds: the folds go on, the closure is short and not quite tight, and there is hardly a
 * burst (Cho, Jun & Ladefoged 2002; Silva 2006 on lenis voicing). h loses most of its breath there.
 */
const WEAK = { closeMs: [-46, -26, -8, 16] as [number, number, number, number], voicing: 0.92, spread: 0.06 };
Object.assign(CONSONANTS.b, { between: { ...CONSONANTS.b, ...WEAK, floorCm2: 0.01, slitCm2: 0.01, noise: 0.8 } });
Object.assign(CONSONANTS.d, { between: { ...CONSONANTS.d, closeMs: [-54, -32, -8, 16], voicing: 0.6, spread: 0.2, noise: 0.8, swing: 0.8 } });
Object.assign(CONSONANTS.g, { between: { ...CONSONANTS.g, ...WEAK, closeMs: [-50, -28, -8, 18], floorCm2: 0.01, slitCm2: 0.01, noise: 1.4 } });
Object.assign(CONSONANTS.j, { between: { ...CONSONANTS.j, closeMs: [-64, -42, -24, 22], voicing: 0.4, spread: 0.28, noise: 2.2 } });
Object.assign(CONSONANTS.h, { between: { ...CONSONANTS.h, closeMs: [-70, -42, -20, 14], voicing: 0.55, spread: 0.45 } });
/** s before i and y is made further back, with the tongue against the palate */
const PALATAL_SS: Consonant = { ...CONSONANTS.ss, place: 0.82, width: 0.09, floorCm2: 0.09, slitCm2: 0.09, noise: 0.8, noiseHz: 3900 };

/** The 7 final sounds of Korean (받침). */
export const CODAS: Record<string, Coda> = {
  n:  { organ: "tip",  place: 0.87, width: 0.070, durMs: 130, nasal: 1.0, isNasal: true },
  m:  { organ: "lip",  place: 0.98, width: 0.055, durMs: 130, nasal: 1.0, isNasal: true },
  ng: { organ: "dors", place: 0.58, width: 0.080, durMs: 130, nasal: 1.0, isNasal: true },
  l:  { organ: "tip",  place: 0.8, width: 0.050, body: [0.6, 0.65, 0.9], durMs: 140, nasal: 0.0, isLateral: true, lateralAreaCm2: 0.22 },
  k:  { organ: "dors", place: 0.58, width: 0.080, durMs: 95, nasal: 0.0, isUnreleasedStop: true },
  t:  { organ: "tip",  place: 0.88, width: 0.070, durMs: 95, nasal: 0.0, isUnreleasedStop: true },
  p:  { organ: "lip",  place: 0.98, width: 0.055, durMs: 95, nasal: 0.0, isUnreleasedStop: true },
};

// one Hangul syllable = first sound, vowel, final (as written: sound changes between syllables are up to the score)
const HG_CHO = ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"];
const HG_JUNG: { vowel: string; glide?: string }[] = [
  { vowel: "a" },                       // ㅏ
  { vowel: "ae" },                      // ㅐ
  { glide: "i", vowel: "a" },           // ㅑ
  { glide: "i", vowel: "ae" },          // ㅒ
  { vowel: "eo" },                      // ㅓ
  { vowel: "e" },                       // ㅔ
  { glide: "i", vowel: "eo" },          // ㅕ
  { glide: "i", vowel: "e" },           // ㅖ
  { vowel: "o" },                       // ㅗ
  { glide: "o", vowel: "a" },           // ㅘ
  { glide: "o", vowel: "ae" },          // ㅙ
  { glide: "o", vowel: "e" },           // ㅚ
  { glide: "i", vowel: "o" },           // ㅛ
  { vowel: "u" },                       // ㅜ
  { glide: "u", vowel: "eo" },          // ㅝ
  { glide: "u", vowel: "e" },           // ㅞ
  { glide: "u", vowel: "i" },           // ㅟ
  { glide: "i", vowel: "u" },           // ㅠ
  { vowel: "eu" },                      // ㅡ
  { glide: "eu", vowel: "i" },          // ㅢ
  { vowel: "i" },                       // ㅣ
];
const HG_JONG = [
  "",  "k", "k", "k", "n", "n", "n", "t", "l", "k", "m", "l", "l", "l",
  "p", "l", "m", "p", "p", "t", "t", "ng","t", "t", "k", "t", "p", "t",
];

const ROM_VOWELS = ["eo", "eu", "ae", "aw", "a", "e", "i", "o", "u"];
const ROM_CODAS = ["ng", "n", "m", "l", "k", "t", "p"];

export interface Syllable {
  vowel: string;
  consonant: Consonant | null;
  /** the vowel starts from this one (ya, wa, 여, 와 …) */
  glide: string | null;
  coda: Coda | null;
  /** written in Hangul: sung with Korean habits */
  korean?: boolean;
}

const read = (syl: string): Syllable | null => {
  const s = syl.normalize("NFC").toLowerCase().trim();
  if (s === "m") return { vowel: "m", consonant: null, glide: null, coda: null };
  const code = s.length === 1 ? s.charCodeAt(0) - 0xac00 : -1;
  if (code >= 0 && code <= 0xd7a3 - 0xac00) {
    const c = HG_CHO[Math.floor(code / 588)];
    const j = HG_JUNG[Math.floor((code % 588) / 28)];
    const f = HG_JONG[code % 28];
    const palatal = j.glide === "i" || (j.vowel === "i" && j.glide !== "eu");
    const first = palatal && c === "s" ? CONSONANTS.sh : palatal && c === "ss" ? PALATAL_SS : c ? CONSONANTS[c] : null;
    return { vowel: j.vowel, consonant: first, glide: j.glide === "i" && /^(j|jj|ch)$/.test(c) ? null : j.glide ?? null, coda: f ? CODAS[f] : null, korean: true };
  }
  // Latin letters: consonant + (y / w) + vowel + final
  let rest = s;
  let coda: Coda | null = null;
  for (const k of ROM_CODAS) {
    const stem = rest.slice(0, -k.length);
    if (rest.endsWith(k) && ROM_VOWELS.some((v) => stem.endsWith(v))) {
      coda = CODAS[k];
      rest = stem;
      break;
    }
  }
  const vowel = ROM_VOWELS.find((v) => rest.endsWith(v));
  if (!vowel) return null;
  let pre = rest.slice(0, -vowel.length);
  let glide: string | null = null;
  if (pre.length > 1 && /[yw]$/.test(pre)) {
    glide = pre.endsWith("y") ? "i" : "u";
    pre = pre.slice(0, -1);
  }
  if (pre && !Object.hasOwn(CONSONANTS, pre)) return null;
  return { vowel, consonant: pre ? CONSONANTS[pre] : null, glide, coda };
};

const cache = new Map<string, Syllable | null>();
const lookup = (s: string): Syllable | null => {
  let r = cache.get(s);
  if (r === undefined) cache.set(s, (r = read(s)));
  return r;
};
export const isSyllable = (s: string): boolean => lookup(s) !== null;
/** a syllable's sounds; an unknown one is sung as "a" (the score schema rejects those before) */
export const parseSyllable = (s: string | undefined): Syllable => lookup(s ?? "a") ?? lookup("a")!;

/** a consonant that starts from silence: the breath comes up this long (s) before the vowel */
export function breathBefore(c: Consonant): number {
  const [t0, , t2] = c.closeMs;
  if (!c.organ) return -t0 / 1000;
  return c.isStop ? 0.045 - t2 / 1000 : Math.min(-t0, 85 - t2) / 1000;
}

/** seconds a syllable needs before its vowel (short, struck notes only what is heard of it) */
export function syllableLead(s: string | undefined, articulation?: string): number {
  const c = parseSyllable(s).consonant;
  if (!c) return 0;
  const full = Math.min(0.14, Math.max(0.06, -c.closeMs[0] / 1000));
  return /^(staccato|accent|marcato)$/.test(articulation ?? "") ? Math.min(full, breathBefore(c) + 0.005) : full;
}

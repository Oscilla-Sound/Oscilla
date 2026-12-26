/** The singing voice is a beta: agents must not pick it on their own. The rule, where agents read it. */

export const VOICE_RULE =
  "NEVER use the instrument `voice` unless the user explicitly asked for singing, vocals, sung lyrics or a voice in this request. " +
  "It is an unfinished beta: words are not pronounced clearly and it is not optimized yet, so it spoils a piece nobody wanted sung. " +
  'A request for a "song", "노래", "music" or a style that usually has a singer (pop, ballad, K-pop…) is NOT such a request: write an instrumental and give the melody to an instrument (violin, flute, piano, trumpet, lead_8bit…). ' +
  "For a choir colour use `choir` (a wordless pad). If the user did ask for a voice, use it and tell them it is a beta with unclear words.";

/** For the result of a check or render: what to do about the voice tracks of a score; undefined if it has none. */
export function voiceNotice(score: unknown): string | undefined {
  const tracks = (score as { tracks?: { name?: string; instrument?: string }[] } | null)?.tracks;
  if (!Array.isArray(tracks)) return undefined;
  const sung = tracks.flatMap((t, i) => (t?.instrument === "voice" || t?.instrument === "female_voice" ? [t.name ? `"${t.name}"` : `track ${i}`] : []));
  if (!sung.length) return undefined;
  return `STOP: this score sings (${sung.join(", ")}) with the beta instrument \`voice\`. Did the user explicitly ask for singing or vocals? If not, give these notes to another instrument and render again. If they did, tell them the voice is a beta and its words are unclear.`;
}

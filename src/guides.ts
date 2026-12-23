/**
 * Playing guides: one Markdown file per instrument (guides/instruments/<name>.md)
 * and per mood (guides/moods/<name>.md), shipped with the package. Each guide
 * ends with a ```json example score that scripts/verify.mjs renders.
 * guides/basics.md (arranging basics) comes with every request.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "guides");
const KINDS = ["instruments", "moods"] as const;
type Kind = (typeof KINDS)[number];

function names(kind: Kind): string[] {
  const dir = join(ROOT, kind);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.slice(0, -3))
    .sort();
}

/** Names of the guides that exist, by kind. */
export function availableGuides(): Record<Kind, string[]> {
  return { instruments: names("instruments"), moods: names("moods") };
}

export function guidePath(kind: Kind, name: string): string {
  return join(ROOT, kind, `${name}.md`);
}

export interface GuideResult {
  guides: { kind: "basics" | "instrument" | "mood"; name: string; text: string }[];
  missing: string[];
  available: Record<Kind, string[]>;
}

/** The arranging basics (guides/basics.md), or undefined if missing. */
export function getBasics(): string | undefined {
  const p = join(ROOT, "basics.md");
  return existsSync(p) ? readFileSync(p, "utf8") : undefined;
}

/** Finds a guide by a loosely written name: "Hip-Hop" → hiphop, "title menu" → title_menu, and the voice's old name. */
function findGuide(available: string[], raw: string): string | undefined {
  const key = (n: string) => n.toLowerCase().replace(/[^a-z0-9]/g, "");
  const wanted = key(raw) === "femalevoice" ? "voice" : key(raw);
  return available.find((n) => key(n) === wanted);
}

/** Collects the requested guides, led by the arranging basics; unknown names go to `missing`. */
export function getGuides(req: { instruments?: string[]; mood?: string; basics?: boolean }): GuideResult {
  const available = availableGuides();
  const out: GuideResult = { guides: [], missing: [], available };
  const basics = getBasics();
  const asked = (req.instruments?.length ?? 0) > 0 || !!req.mood;
  if (asked && req.basics !== false && basics) out.guides.push({ kind: "basics", name: "basics", text: basics });
  const want: [Kind, string][] = [
    ...[...new Set(req.instruments ?? [])].map((n) => ["instruments", n] as [Kind, string]),
    ...(req.mood ? [["moods", req.mood] as [Kind, string]] : []),
  ];
  for (const [kind, raw] of want) {
    const name = findGuide(available[kind], raw);
    if (name) {
      if (out.guides.some((g) => g.name === name && g.kind === (kind === "instruments" ? "instrument" : "mood"))) continue; // asked twice under two names
      out.guides.push({ kind: kind === "instruments" ? "instrument" : "mood", name, text: readFileSync(guidePath(kind, name), "utf8") });
    } else {
      out.missing.push(kind === "moods" ? `mood:${raw.trim()}` : raw.trim());
    }
  }
  return out;
}

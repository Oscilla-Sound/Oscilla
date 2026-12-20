/**
 * Style lookup. The style list itself lives in types.ts.
 */
import { STYLES, type InstrumentDef, type Style, type StyleFn } from "./types.js";

export { STYLES, type Style };

/** Renderer for a style, or null if the instrument doesn't offer it. */
export function styleRenderer(def: InstrumentDef, style: Style): StyleFn | null {
  return def.styles[style] ?? null;
}

export function stylesOf(def: InstrumentDef): Style[] {
  return STYLES.filter((s) => styleRenderer(def, s) !== null);
}

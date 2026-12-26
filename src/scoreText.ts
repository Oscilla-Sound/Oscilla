/**
 * Writes an edited score back into the text it came from: whatever did not change keeps its exact characters (number
 * spelling such as 1.0, spacing, line ends, the author's layout); only changed, new and removed values differ.
 */
type Json = any;

interface Item {
  /** the text before this item: the separator, and for objects the key with its colon */
  gap: string;
  key?: string;
  node: Node;
}
interface Node {
  text: string;
  value: Json;
  /** objects and arrays */
  items?: Item[];
  /** text between the last item and the closing bracket */
  tail?: string;
}

/** The text is known to be valid JSON. */
function parse(text: string): { before: string; root: Node; after: string } {
  let i = 0;
  const space = () => {
    while (i < text.length && " \t\r\n".includes(text[i])) i++;
  };
  const string = () => {
    i++;
    while (text[i] !== '"') i += text[i] === "\\" ? 2 : 1;
    i++;
  };
  const value = (): Node => {
    const from = i;
    const open = text[i];
    if (open !== "{" && open !== "[") {
      if (open === '"') string();
      else while (i < text.length && !" \t\r\n,]}".includes(text[i])) i++;
      const t = text.slice(from, i);
      return { text: t, value: JSON.parse(t) };
    }
    i++;
    const items: Item[] = [];
    let mark = i;
    for (;;) {
      space();
      if (text[i] === "]" || text[i] === "}") break;
      if (text[i] === ",") {
        i++;
        space();
      }
      let key: string | undefined;
      if (open === "{") {
        const k = i;
        string();
        key = JSON.parse(text.slice(k, i));
        space();
        i++; // the colon
        space();
      }
      const gap = text.slice(mark, i);
      items.push({ gap, key, node: value() });
      mark = i;
    }
    const tail = text.slice(mark, i);
    i++;
    const v: Json = open === "[" ? items.map((x) => x.node.value) : {};
    // defineProperty: a key named __proto__ is data, as for JSON.parse
    if (open === "{") for (const x of items) Object.defineProperty(v, x.key!, { value: x.node.value, enumerable: true, configurable: true, writable: true });
    return { text: text.slice(from, i), value: v, items, tail };
  };
  space();
  const from = i;
  const root = value();
  return { before: text.slice(0, from), root, after: text.slice(i) };
}

const isObject = (v: Json) => v !== null && typeof v === "object";
const entries = (v: Json) => Object.entries(v).filter(([, x]) => x !== undefined);

/** one value on one line */
function line(v: Json, loose = true): string {
  const comma = loose ? ", " : ",";
  if (Array.isArray(v)) return `[${v.map((x) => line(x, loose)).join(comma)}]`;
  if (!isObject(v)) return JSON.stringify(v);
  const rows = entries(v).map(([k, x]) => `${JSON.stringify(k)}:${loose ? " " : ""}${line(x, loose)}`);
  return rows.length ? (loose ? `{ ${rows.join(comma)} }` : `{${rows.join(comma)}}`) : "{}";
}

/** a song or track over several lines, with one note (or curve point) per line */
function block(v: Json, pad: string, unit: string): string {
  const inner = pad + unit;
  const rows = Array.isArray(v)
    ? v.map((x) => inner + (isObject(x) && Array.isArray(x.notes) ? block(x, inner, unit) : line(x)))
    : entries(v).map(([k, x]) => `${inner}${JSON.stringify(k)}: ${Array.isArray(x) && x.some(isObject) ? block(x, inner, unit) : line(x)}`);
  const [open, close] = Array.isArray(v) ? "[]" : "{}";
  return rows.length ? `${open}\n${rows.join(",\n")}\n${pad}${close}` : open + close;
}

class Writer {
  readonly eol: string;
  readonly unit: string;
  readonly flat: boolean;
  /** "a": 1 rather than "a":1 */
  readonly loose: boolean;
  /** the file writes a note on one line */
  readonly noteLines: boolean;
  constructor(text: string) {
    this.eol = text.includes("\r\n") ? "\r\n" : "\n";
    this.flat = !/\n\s*\S/.test(text.trim());
    this.unit = /\n([ \t]+)"/.exec(text)?.[1] ?? "  ";
    this.loose = /"\s*:\s/.test(text);
    this.noteLines = !/\{\s*\n[^{}]*"pitch"/.test(text);
  }

  /** a value that was not in the file, at an indentation */
  fresh(v: Json, pad: string, sibling?: string): string {
    const oneLine = this.flat || !isObject(v) || (sibling !== undefined ? !sibling.includes("\n") : false);
    if (oneLine) {
      const t = line(v, this.loose);
      return sibling && /^\{\S/.test(sibling) ? t.replace(/^\{ /, "{").replace(/ \}$/, "}") : t;
    }
    const t = this.noteLines
      ? Array.isArray(v) ? (v.some(isObject) ? block(v, pad, this.unit) : line(v)) : Array.isArray(v.notes) ? block(v, pad, this.unit) : line(v)
      : JSON.stringify(v, null, this.unit).replace(/\n/g, `\n${pad}`);
    return t.replace(/\n/g, this.eol);
  }

  write(v: Json, old: Node, pad: string): string {
    if (JSON.stringify(v) === JSON.stringify(old.value)) return old.text;
    if (!isObject(v) || !old.items || Array.isArray(v) !== Array.isArray(old.value)) return this.fresh(v, pad);
    const array = Array.isArray(v);
    const first = old.items[0];
    // indentation of the items: from the file, else one step in
    const inner = /\n([ \t]*)[^\n]*$/.exec(first?.gap ?? "")?.[1] ?? (first ? pad : pad + this.unit);
    const split = !this.flat && (first ? /\n/.test(first.gap) : array && v.some(isObject));
    const lead = first ? first.gap.slice(0, first.gap.length - first.gap.trimStart().length) : split ? this.eol + inner : "";
    const tail = first ? old.tail! : split ? this.eol + pad : "";
    const comma = split ? `,${this.eol}${inner}` : this.loose ? ", " : ",";
    const rows: { sep: string; body: string }[] = [];
    // an item of the file keeps the separator and spacing in front of it
    const keep = (x: Item, value: Json) => {
      const skip = x.gap.length - x.gap.trimStart().replace(/^,\s*/, "").length;
      const sep = x.gap.slice(0, skip);
      rows.push({ sep: sep.includes(",") ? sep : comma, body: x.gap.slice(skip) + this.write(value, x.node, inner) });
    };
    if (array) {
      const a = old.items.map((x) => JSON.stringify(x.node.value));
      const b = (v as Json[]).map((x) => JSON.stringify(x));
      const lastA = new Map(a.map((t, k) => [t, k]));
      const lastB = new Map(b.map((t, k) => [t, k]));
      let i = 0;
      for (let j = 0; j < b.length; j++) {
        // values that are gone from here on were deleted, if this one comes later in the file
        while (i < a.length && a[i] !== b[j] && (lastA.get(b[j]) ?? -1) > i && !((lastB.get(a[i]) ?? -1) > j)) i++;
        const isNew = i >= a.length || (a[i] !== b[j] && (lastB.get(a[i]) ?? -1) > j);
        if (isNew) rows.push({ sep: comma, body: this.fresh(v[j], inner, isObject(v[j]) ? old.items.find((x) => isObject(x.node.value))?.node.text : undefined) });
        else keep(old.items[i++], v[j]);
      }
    } else {
      const had = new Set<string>();
      for (const x of old.items) {
        had.add(x.key!);
        if (Object.hasOwn(v, x.key!) && v[x.key!] !== undefined) keep(x, v[x.key!]);
      }
      for (const [k, x] of entries(v)) if (!had.has(k)) rows.push({ sep: comma, body: `${JSON.stringify(k)}:${this.loose ? " " : ""}${this.fresh(x, inner)}` });
    }
    const [open, close] = array ? "[]" : "{}";
    if (!rows.length) return open + close;
    return open + lead + rows.map((r, k) => (k ? r.sep : "") + r.body).join("") + tail + close;
  }
}

/** Score as text: laid out like `like`, the text it came from; without one, a note per line. */
export function formatScore(score: unknown, like?: string): string {
  if (like === undefined) return block(score, "", "  ") + "\n";
  const { before, root, after } = parse(like);
  const text = before + new Writer(like).write(score, root, "") + after;
  // the layout is a courtesy, the content is not
  const same = (a: Json, b: Json): boolean =>
    isObject(a) && isObject(b) ? Array.isArray(a) === Array.isArray(b) && entries(a).length === entries(b).length && entries(a).every(([k, x]) => Object.hasOwn(b, k) && same(x, b[k])) : a === b;
  try {
    if (same(JSON.parse(text), score)) return text;
  } catch {
    // fall through
  }
  return block(score, "", "  ") + "\n";
}

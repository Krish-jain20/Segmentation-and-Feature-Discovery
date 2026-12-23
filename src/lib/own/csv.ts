export interface Column {
  name: string;
  /** Every distinct value, trimmed. */
  dict: string[];
  /** For each row, its place in dict. */
  codes: Uint32Array;
}

export interface Table {
  rows: number;
  columns: Column[];
}

export const MAX_BYTES = 25 * 1024 * 1024;
export const MAX_ROWS = 200_000;
export const MIN_ROWS = 100;

/** Something the visitor can put right. The message is shown as it is. */
export class FileProblem extends Error {}

export function decode(bytes: Uint8Array): string {
  if (bytes[0] === 0x50 && bytes[1] === 0x4b)
    throw new FileProblem("That looks like an Excel file. Save it as CSV first, then add it here.");
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/** The separator that appears most often in the first line, outside quotes. */
function separator(text: string): string {
  const seen: Record<string, number> = { ",": 0, ";": 0, "\t": 0, "|": 0 };
  let quoted = false;
  for (const c of text.slice(0, 20_000)) {
    if (c === '"') quoted = !quoted;
    else if (quoted) continue;
    else if (c === "\n" || c === "\r") break;
    else if (c in seen) seen[c]++;
  }
  return Object.keys(seen).reduce((a, b) => (seen[b] > seen[a] ? b : a));
}

export function parseCsv(source: string): Table {
  const text = source.charCodeAt(0) === 0xfeff ? source.slice(1) : source;
  const split = separator(text);
  const end = text.length;
  let at = 0;

  /** Reads one line into fields. Quoted fields may hold separators, line breaks and doubled quotes. */
  const line = (): string[] => {
    const fields: string[] = [];
    for (;;) {
      let value: string;
      let start = at;
      while (text[start] === " ") start++;
      if (text[start] === '"') {
        value = "";
        at = start + 1;
        for (;;) {
          const close = text.indexOf('"', at);
          if (close === -1) throw new FileProblem("A quotation mark in this file is never closed, so its rows can’t be read.");
          value += text.slice(at, close);
          at = close + 1;
          if (text[at] !== '"') break;
          value += '"';
          at++;
        }
        while (at < end && text[at] !== split && text[at] !== "\n" && text[at] !== "\r") at++;
      } else {
        start = at;
        while (at < end && text[at] !== split && text[at] !== "\n" && text[at] !== "\r") at++;
        value = text.slice(start, at);
      }
      fields.push(value.trim());
      if (text[at] === split) {
        at++;
        continue;
      }
      if (text[at] === "\r") at++;
      if (text[at] === "\n") at++;
      return fields;
    }
  };

  let header: string[] = [];
  while (at < end && header.every((h) => !h)) header = line();
  if (header.every((h) => !h)) throw new FileProblem("That file is empty.");
  if (header.length < 3) throw new FileProblem("That file needs at least three columns: an outcome and two traits.");

  const used = new Set<string>();
  const names = header.map((h, i) => {
    const base = h || `Column ${i + 1}`;
    let name = base;
    for (let n = 2; used.has(name); n++) name = `${base} (${n})`;
    used.add(name);
    return name;
  });

  const maps = names.map(() => new Map<string, number>());
  const codes: number[][] = names.map(() => []);
  let rows = 0;
  while (at < end) {
    const fields = line();
    if (fields.length === 1 && !fields[0]) continue;
    if (fields.length > names.length && fields.slice(names.length).some(Boolean))
      throw new FileProblem(`Row ${rows + 2} has more values than there are column names, so the file can’t be read safely.`);
    if (++rows > MAX_ROWS) throw new FileProblem(`That file has more than ${MAX_ROWS.toLocaleString("en")} rows. Try a random sample of it.`);
    for (let c = 0; c < names.length; c++) {
      const value = fields[c] ?? "";
      let code = maps[c].get(value);
      if (code === undefined) maps[c].set(value, (code = maps[c].size));
      codes[c].push(code);
    }
  }
  if (rows < MIN_ROWS) throw new FileProblem(`That file has ${rows} rows. It needs at least ${MIN_ROWS}, and thousands work far better.`);

  return {
    rows,
    columns: names.map((name, c) => ({ name, dict: [...maps[c].keys()], codes: Uint32Array.from(codes[c]) })),
  };
}

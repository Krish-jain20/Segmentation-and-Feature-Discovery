import type { Column, Table } from "./csv.ts";
import type { ColumnProfile, OwnSpec, Profile } from "./types.ts";

const BLANK = new Set(["", "na", "n/a", "#n/a", "nan", "null", "?", "unknown"]);
export const isBlank = (value: string) => BLANK.has(value.toLowerCase());

/** Reads 1200, 1,200, 1,00,000, -3.5, $40 and 12%. Anything else is not a number. */
export function toNumber(value: string): number {
  const plain = value.replace(/^([-+]?)[$£€₹]/, "$1").replace(/%$/, "");
  if (!/^[-+]?(\d{1,3}(,\d{2,3})*,\d{3}|\d+)?(\.\d+)?(e[-+]?\d+)?$/i.test(plain) || !/\d/.test(plain)) return NaN;
  return Number(plain.replaceAll(",", ""));
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const day = (y: number, m: number, d: number) => {
  const t = Date.UTC(y, m - 1, d);
  return m >= 1 && m <= 12 && new Date(t).getUTCDate() === d ? t / 86_400_000 : NaN;
};

/** Days since 1970. monthFirst settles dates such as 03/04/2026. */
export function toDay(value: string, monthFirst: boolean): number {
  let m = value.match(/^(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?(?:[T ].*)?$/);
  if (m) return day(+m[1], +m[2], +(m[3] ?? 1));
  m = value.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?:[T ,].*)?$/);
  if (m) {
    const year = +m[3] < 100 ? 2000 + +m[3] : +m[3];
    return monthFirst ? day(year, +m[1], +m[2]) : day(year, +m[2], +m[1]);
  }
  m = value.match(/^(?:(\d{1,2})[ -])?([a-z]{3})[a-z]*[ -](?:(\d{1,2}),? )?(\d{4})$/i);
  if (m) return day(+m[4], MONTHS.indexOf(m[2].toLowerCase()) + 1, +(m[1] ?? m[3] ?? 1));
  return NaN;
}

/** Whether the column holds dates, and which way round they are. Null when it does not. */
export function dateOrder(column: Column): { monthFirst: boolean } | null {
  const values = column.dict.filter((v) => !isBlank(v));
  if (values.length === 0) return null;
  const reads = (monthFirst: boolean) => values.filter((v) => !Number.isNaN(toDay(v, monthFirst))).length / values.length;
  const dayFirst = reads(false);
  const other = reads(true);
  if (Math.max(dayFirst, other) < 0.95) return null;
  return { monthFirst: other > dayFirst };
}

const CODES = new Set([-1, -9, -99, -999, -9999, 99, 997, 998, 999, 9997, 9998, 9999, 99999, 999999]);

/** Numbers such as 999 that sit far away from everything else in the column. */
export function strayCodes(column: Column, ignore: number[] = []): number[] {
  const counts = new Map<number, number>();
  for (const code of column.codes) counts.set(code, (counts.get(code) ?? 0) + 1);
  const real: [number, number][] = [];
  const suspects: number[] = [];
  for (const [code, n] of counts) {
    const value = toNumber(column.dict[code]);
    if (Number.isNaN(value) || ignore.includes(value)) continue;
    if (CODES.has(value) && n >= 3) suspects.push(value);
    else real.push([value, n]);
  }
  if (real.length < 2 || suspects.length === 0) return [];
  real.sort((a, b) => a[0] - b[0]);
  const total = real.reduce((sum, [, n]) => sum + n, 0);
  let seen = 0;
  const high = real.find(([, n]) => (seen += n) >= total * 0.995)![0];
  const low = real[0][0];
  return suspects.filter((v) => (v < 0 ? low >= 0 : v > Math.max(high * 1.5, high + 10))).sort((a, b) => a - b);
}

const OUTCOME = /respon|repl(y|ied)|convert|conversion|churn|default|target|outcome|label|bought|purchas|subscri|click|fraud|surviv|joined|accepted|renewed|signed/i;
const YES = ["1", "yes", "y", "true", "t"];
const ID = /(^|[_\s-])(id|uuid|guid|key|ref|number|no)$|^id/i;

export function profileTable(table: Table): Profile {
  const { rows } = table;
  const codes = new Set<number>();
  const columns = table.columns.map((column): ColumnProfile => {
    const counts = new Uint32Array(column.dict.length);
    for (const code of column.codes) counts[code]++;
    let blanks = 0;
    const real: { value: string; n: number }[] = [];
    column.dict.forEach((value, i) => (isBlank(value) ? (blanks += counts[i]) : real.push({ value, n: counts[i] })));
    real.sort((a, b) => b.n - a.n);
    const distinct = real.length;
    const filled = rows - blanks;
    const base = { name: column.name, distinct, blanks, values: distinct <= 12 ? real.map((v) => v.value) : [] };

    if (distinct === 0) return { ...base, kind: "unusable", note: "Empty" };
    if (distinct === 1) return { ...base, kind: "unusable", note: "Only one value" };
    const numeric = real.filter((v) => !Number.isNaN(toNumber(v.value))).reduce((sum, v) => sum + v.n, 0) >= filled * 0.98;
    if (numeric) {
      const whole = real.every((v) => Number.isInteger(toNumber(v.value)));
      if (whole && distinct > filled * 0.98 && (ID.test(column.name) || distinct === filled))
        return { ...base, kind: "unusable", note: "Different on every row" };
      for (const code of strayCodes(column)) codes.add(code);
      return { ...base, kind: "number", note: null };
    }
    if (dateOrder(column)) return { ...base, kind: "date", note: "Dates are only used to split the file into periods" };
    if (distinct > filled * 0.5) return { ...base, kind: "unusable", note: "Different on almost every row" };
    return { ...base, kind: "text", note: null };
  });

  const two = columns.filter((c) => c.distinct === 2 && c.kind !== "date");
  const outcome =
    two.find((c) => OUTCOME.test(c.name)) ??
    columns.find((c) => OUTCOME.test(c.name) && (c.values.length > 1 || (c.distinct === 1 && c.blanks > 0))) ??
    two.at(-1) ??
    columns.find((c) => c.values.length > 1);
  const yes = outcome?.values.find((v) => YES.includes(v.toLowerCase())) ?? outcome?.values.at(-1) ?? null;
  const guess: OwnSpec = {
    outcome: outcome?.name ?? "",
    yes: outcome?.distinct === 1 ? null : yes,
    date: columns.find((c) => c.kind === "date")?.name ?? null,
    banned: [],
    missing: [...codes].sort((a, b) => a - b),
    direction: "low",
    minPercent: 1,
    dropUnstable: false,
  };
  return { rows, columns, guess };
}

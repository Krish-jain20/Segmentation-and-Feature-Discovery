import type { StageId, TestId } from "@engine";
import { FileProblem, type Column, type Table } from "./csv.ts";
import { dateOrder, isBlank, strayCodes, toDay, toNumber } from "./profile.ts";
import { writeReport, reportAgrees } from "./report.ts";
import type { CheckRow, OwnFix, OwnSpec, OwnView, Profile, Segment, Status } from "./types.ts";

/**
 * The pipeline for a visitor's own file. It follows lib/engine.js, with three
 * differences that real data needs: it can look for high groups as well as low,
 * it only reports groups that beat shuffled data, and it does not report the
 * same people twice under two names.
 */

const MAX_BANDS = 7;
const CUBE = 512; // 8 x 8 x 8, code 0 is missing and never forms a rule
const MAX_TRAITS = 40;
/** Row visits that take a laptop about five seconds. */
const BUDGET = 1e9;
/** What to give up, in order, when a file is too large for the full search: shuffles, then rules of three. */
const PLANS = [
  { depth: 3, shuffles: 100 },
  { depth: 3, shuffles: 40 },
  { depth: 2, shuffles: 100 },
  { depth: 2, shuffles: 40 },
  { depth: 2, shuffles: 20 },
];
/** Fewer expected outcomes than this and a period says nothing about a rule. */
const JUDGE = 5;
const ENOUGH = 30;

interface Trait {
  name: string;
  column: Column;
  numeric: boolean;
  /** Band of each row, 0 when missing or too rare to use. */
  band: Uint8Array;
  labels: string[];
  /** Lowest and highest value in each band. Empty for words. */
  bounds: [number, number][];
}
interface Rule {
  combo: number[];
  /** First and last band of each condition. Only neighbouring number bands are ever joined. */
  bands: [number, number][];
  size: number;
  hits: number;
  score: number;
}

const whole = (x: number) => x.toLocaleString("en");
const percent = (x: number) => `${(100 * x).toFixed(2)}%`;
const show = (x: number) => String(Number(x.toPrecision(12)));
const range = (low: number, high: number) => (low === high ? show(low) : `${show(low)} to ${show(high)}`);
const plural = (n: number, one: string, many = `${one}s`) => `${whole(n)} ${n === 1 ? one : many}`;
const list = (names: string[]) =>
  names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Puts a column's values into at most seven bands. A very common value gets a band of its own. */
function makeTrait(column: Column, rows: Uint32Array, missing: number[]): Trait {
  const counts = new Uint32Array(column.dict.length);
  for (const row of rows) counts[column.codes[row]]++;
  const values: { code: number; n: number; x: number }[] = [];
  let filled = 0;
  let numeric = 0;
  column.dict.forEach((value, code) => {
    if (!counts[code] || isBlank(value)) return;
    const x = toNumber(value);
    if (missing.includes(x)) return;
    filled += counts[code];
    if (!Number.isNaN(x)) numeric += counts[code];
    values.push({ code, n: counts[code], x });
  });
  const isNumber = filled > 0 && numeric >= filled * 0.98;
  const map = new Uint8Array(column.dict.length);
  let labels: string[];
  let bounds: Trait["bounds"] = [];

  if (isNumber) {
    const sorted = values.filter((v) => !Number.isNaN(v.x)).sort((a, b) => a.x - b.x);
    let bands: { items: typeof sorted; n: number }[] = [];
    if (new Set(sorted.map((v) => v.x)).size <= 5) {
      for (const v of sorted) {
        const last = bands.at(-1);
        if (last && last.items[0].x === v.x) last.items.push(v), (last.n += v.n);
        else bands.push({ items: [v], n: v.n });
      }
    } else {
      const target = numeric / 5;
      let open: (typeof bands)[number] | null = null;
      for (const v of sorted) {
        const previous = bands.at(-1);
        if (previous && previous.items.at(-1)!.x === v.x) previous.items.push(v), (previous.n += v.n);
        else if (v.n >= target) bands.push({ items: [v], n: v.n }), (open = null);
        else if (open && open.n + v.n / 2 < target) open.items.push(v), (open.n += v.n);
        else bands.push((open = { items: [v], n: v.n }));
      }
      while (bands.length > MAX_BANDS) {
        let best = 0;
        for (let i = 1; i < bands.length - 1; i++)
          if (bands[i].n + bands[i + 1].n < bands[best].n + bands[best + 1].n) best = i;
        bands = bands.toSpliced(best, 2, {
          items: [...bands[best].items, ...bands[best + 1].items],
          n: bands[best].n + bands[best + 1].n,
        });
      }
    }
    bands.forEach((b, i) => {
      for (const v of b.items) map[v.code] = i + 1;
    });
    bounds = bands.map((b) => [b.items[0].x, b.items.at(-1)!.x]);
    labels = bounds.map(([low, high]) => `${column.name} ${range(low, high)}`);
  } else {
    values.sort((a, b) => b.n - a.n);
    labels = values.slice(0, MAX_BANDS).map((v, i) => {
      map[v.code] = i + 1;
      return `${column.name}: ${column.dict[v.code]}`;
    });
  }

  const band = new Uint8Array(rows.length);
  for (let i = 0; i < rows.length; i++) band[i] = map[column.codes[rows[i]]];
  return { name: column.name, column, numeric: isNumber, band, labels, bounds };
}

const monthName = new Intl.DateTimeFormat("en", { month: "short", year: "numeric", timeZone: "UTC" });
const dayName = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const MONTH = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*$/i;
const monthIndex = (v: string) => "janfebmaraprmayjunjulaugsepoctnovdec".indexOf(v.slice(0, 3).toLowerCase());

/** Splits the rows into two to six periods, in order. 255 marks a row with no date. */
function makePeriods(column: Column, rows: Uint32Array): { period: Uint8Array; names: string[] } | string {
  const order = dateOrder(column);
  const counts = new Map<number, number>();
  for (const row of rows) counts.set(column.codes[row], (counts.get(column.codes[row]) ?? 0) + 1);
  const all = [...counts].filter(([code]) => !isBlank(column.dict[code]));
  const label = (v: string) => (order ? dayName.format(toDay(v, order.monthFirst) * 86_400_000) : v);
  const place = (v: string) =>
    order ? toDay(v, order.monthFirst) : !Number.isNaN(toNumber(v)) ? toNumber(v) : MONTH.test(v) ? monthIndex(v) : NaN;

  let values = all.map(([code, n]) => ({ code, n, text: column.dict[code], x: place(column.dict[code]) }));
  const ordered = values.every((v) => !Number.isNaN(v.x)) || order !== null;
  if (ordered) values = values.filter((v) => !Number.isNaN(v.x)).sort((a, b) => a.x - b.x);
  const distinct = new Set(values.map((v) => (ordered ? v.x : v.text)));
  if (distinct.size < 2) return `“${column.name}” holds only one date, so there are no periods to compare.`;
  if (!ordered && distinct.size > 6) return `“${column.name}” doesn’t read as dates, so the file can’t be split into periods.`;

  const map = new Uint8Array(column.dict.length).fill(255);
  let names: string[] = [];
  const months = order ? [...new Set(values.map((v) => monthName.format(v.x * 86_400_000)))] : [];
  if (distinct.size <= 6) {
    const keys = [...distinct];
    names = keys.map((k) => label(values.find((v) => (ordered ? v.x : v.text) === k)!.text));
    for (const v of values) map[v.code] = keys.indexOf(ordered ? v.x : v.text);
  } else if (months.length >= 2 && months.length <= 6) {
    names = months;
    for (const v of values) map[v.code] = months.indexOf(monthName.format(v.x * 86_400_000));
  } else {
    const total = values.reduce((sum, v) => sum + v.n, 0);
    const blocks: (typeof values)[] = [];
    let seen = 0;
    let last = NaN;
    for (const v of values) {
      const block = Math.min(3, Math.floor((4 * seen) / total));
      if (v.x === last || (blocks.length && block < blocks.length)) blocks.at(-1)!.push(v);
      else blocks.push([v]);
      seen += v.n;
      last = v.x;
    }
    if (blocks.length < 2) return `Almost every row in “${column.name}” has the same date, so there are no periods to compare.`;
    blocks.forEach((block, i) => {
      for (const v of block) map[v.code] = i;
      names.push(block[0].x === block.at(-1)!.x ? label(block[0].text) : `${label(block[0].text)} to ${label(block.at(-1)!.text)}`);
    });
  }
  const period = new Uint8Array(rows.length);
  for (let i = 0; i < rows.length; i++) period[i] = map[column.codes[rows[i]]];
  return { period, names };
}

function combosOf(traits: number, depth: number): number[][] {
  const out: number[][] = [];
  for (let a = 0; a < traits; a++) {
    out.push([a]);
    for (let b = a + 1; b < traits && depth > 1; b++) {
      out.push([a, b]);
      for (let c = b + 1; c < traits && depth > 2; c++) out.push([a, b, c]);
    }
  }
  return out;
}

/** One cube of counts per combination. Pass rows to count only those. */
function tally(traits: Trait[], combos: number[][], rows: Uint32Array | null, into: Int32Array) {
  into.fill(0);
  // Lining the chosen rows up first keeps the inner loops short.
  const bands = traits.map(({ band }) => {
    if (!rows) return band;
    const out = new Uint8Array(rows.length);
    for (let t = 0; t < out.length; t++) out[t] = band[rows[t]];
    return out;
  });
  const n = bands[0].length;
  const pair = new Uint16Array(n);
  let paired = "";
  combos.forEach((combo, j) => {
    const at = j * CUBE;
    const a = bands[combo[0]];
    if (combo.length === 1) {
      for (let t = 0; t < n; t++) into[at + (a[t] << 6)]++;
      return;
    }
    const key = `${combo[0]} ${combo[1]}`;
    if (paired !== key) {
      const b = bands[combo[1]];
      for (let t = 0; t < n; t++) pair[t] = (a[t] << 6) + (b[t] << 3);
      paired = key;
    }
    if (combo.length === 2) for (let t = 0; t < n; t++) into[at + pair[t]]++;
    else {
      const c = bands[combo[2]];
      for (let t = 0; t < n; t++) into[at + pair[t] + c[t]]++;
    }
  });
}

const PERSONAL =
  /(^|[^a-z])(age|dob|birth\w*|gender|sex|race|ethnic\w*|religion|nationality|marital\w*|married|disab\w*|zip\w*|post ?code|pin ?code|language|pregnan\w*)([^a-z]|$)/i;

/** Yields a summary as each stage ends, and null whenever it is a good moment to pause. */
export function* runOwn(table: Table, spec: OwnSpec, profile: Profile): Generator<{ stage: StageId; summary: string } | null, OwnView> {
  // Write the brief
  const outcome = table.columns.find((c) => c.name === spec.outcome);
  if (!outcome) throw new FileProblem("Choose the outcome column first.");
  const isYes = outcome.dict.map((v) => (spec.yes === null ? !isBlank(v) : v === spec.yes));
  const known = outcome.dict.map((v) => spec.yes === null || !isBlank(v));
  const kept: number[] = [];
  for (let i = 0; i < table.rows; i++) if (known[outcome.codes[i]]) kept.push(i);
  const rows = Uint32Array.from(kept);
  const N = rows.length;
  const y = new Uint8Array(N);
  let P = 0;
  for (let i = 0; i < N; i++) P += y[i] = isYes[outcome.codes[rows[i]]] ? 1 : 0;
  if (P === 0 || P === N)
    throw new FileProblem(`Every row has the same outcome in “${outcome.name}”, so there is nothing to compare. Choose another column or another value.`);
  const base = P / N;
  const low = spec.direction === "low";
  const sign = low ? -1 : 1;

  const usable = new Set(profile.columns.filter((c) => c.note === null).map((c) => c.name));
  const traits: Trait[] = [];
  for (const column of table.columns) {
    if (column === outcome || column.name === spec.date || !usable.has(column.name) || spec.banned.includes(column.name)) continue;
    const trait = makeTrait(column, rows, spec.missing);
    if (trait.labels.length > 1 || trait.band.includes(0)) traits.push(trait);
    yield null;
  }
  if (traits.length < 2) throw new FileProblem("At least two traits are needed. Allow another column and run again.");
  if (traits.length > MAX_TRAITS)
    throw new FileProblem(`${traits.length} traits is more than a browser can search. Ban some columns until ${MAX_TRAITS} or fewer are left.`);
  yield { stage: "spec", summary: `${traits.length} traits, ${whole(N)} rows` };

  // Cut on one trait
  const rarer = new Uint32Array(Math.min(P, N - P));
  const rareIsYes = P <= N - P;
  for (let i = 0, k = 0; i < N; i++) if (y[i] === (rareIsYes ? 1 : 0)) rarer[k++] = i;
  const singles = combosOf(traits.length, 1);
  const singleSize = new Int32Array(singles.length * CUBE);
  const singleRare = new Int32Array(singles.length * CUBE);
  tally(traits, singles, null, singleSize);
  tally(traits, singles, rarer, singleRare);
  const oneBand = (a: number, v: number) => {
    const size = singleSize[a * CUBE + (v << 6)];
    const rare = singleRare[a * CUBE + (v << 6)];
    return { size, hits: rareIsYes ? rare : size - rare };
  };
  // Large enough to matter, and large enough to expect thirty of the rarer outcome.
  const least = Math.max(Math.ceil((N * spec.minPercent) / 100), Math.ceil(ENOUGH / Math.min(base, 1 - base)));
  let alone: number | null = null;
  traits.forEach((t, a) =>
    t.labels.forEach((_, v) => {
      const { size, hits } = oneBand(a, v + 1);
      const lift = hits / size / base;
      if (size >= least && (alone === null || sign * (lift - alone) > 0)) alone = lift;
    }),
  );
  yield { stage: "cuts", summary: alone === null ? "no band is large enough" : `best alone: ${(alone as number).toFixed(2)}× base rate` };

  // Combine the traits, then shuffle the outcomes to learn what luck alone can do
  const cost = (plan: (typeof PLANS)[number]) => combosOf(traits.length, plan.depth).length * (N + plan.shuffles * rarer.length);
  const { depth, shuffles } = PLANS.find((plan) => cost(plan) <= BUDGET) ?? PLANS.at(-1)!;
  const combos = combosOf(traits.length, depth);
  const cubes = combos.length * CUBE;
  const sizes = new Int32Array(cubes);
  const counts = new Int32Array(cubes);
  tally(traits, combos, null, sizes);
  yield null;
  const eligible: number[] = [];
  combos.forEach((combo, j) => {
    for (let a = 1; a < 8; a++)
      for (let b = combo.length > 1 ? 1 : 0; b < (combo.length > 1 ? 8 : 1); b++)
        for (let c = combo.length > 2 ? 1 : 0; c < (combo.length > 2 ? 8 : 1); c++) {
          const cell = j * CUBE + (a << 6) + (b << 3) + c;
          if (sizes[cell] >= least && sizes[cell] < N) eligible.push(cell);
        }
  });
  // How far a group sits from the base rate, weighted by the square root of its size.
  const spread = Math.sqrt(base * (1 - base));
  const expected = Float64Array.from(eligible, (cell) => sizes[cell] * (rareIsYes ? base : 1 - base));
  const weight = Float64Array.from(eligible, (cell) => (rareIsYes ? sign : -sign) / Math.sqrt(sizes[cell]) / spread);
  const scoreAll = (keep?: Float64Array) => {
    let best = 0;
    for (let k = 0; k < eligible.length; k++) {
      const score = (counts[eligible[k]] - expected[k]) * weight[k];
      if (keep) keep[k] = score;
      if (score > best) best = score;
    }
    return best;
  };
  tally(traits, combos, rarer, counts);
  const scores = new Float64Array(eligible.length);
  const best = scoreAll(scores);
  const rules: Rule[] = eligible.map((cell, k) => {
    const combo = combos[Math.floor(cell / CUBE)];
    return {
      combo,
      bands: [(cell >> 6) & 7, (cell >> 3) & 7, cell & 7].slice(0, combo.length).map((v): [number, number] => [v, v]),
      size: sizes[cell],
      hits: rareIsYes ? counts[cell] : sizes[cell] - counts[cell],
      score: scores[k],
    };
  });
  yield null;

  const next = random(20260 + N);
  const deck = Uint32Array.from({ length: N }, (_, i) => i);
  const drawn = deck.subarray(0, rarer.length);
  const luck: number[] = [];
  for (let s = 0; s < shuffles && eligible.length > 0; s++) {
    for (let i = 0; i < drawn.length; i++) {
      const j = i + Math.floor(next() * (N - i));
      const swap = deck[i];
      deck[i] = deck[j];
      deck[j] = swap;
    }
    tally(traits, combos, drawn, counts);
    luck.push(scoreAll());
    yield null;
  }
  const matched = luck.filter((q) => q >= best).length;
  // A rule has to beat 95 in every 100 shuffles to be worth showing.
  const allowed = shuffles / 20;
  const bar = luck.length ? luck.toSorted((a, b) => b - a)[allowed - 1] : Infinity;
  yield { stage: "combos", summary: `${whole(rules.length)} rules tested${depth === 2 ? ", in pairs" : ""}` };

  // Recheck each period, and keep the strongest rules that are about different people
  const dateColumn = table.columns.find((c) => c.name === spec.date);
  const periods = dateColumn ? makePeriods(dateColumn, rows) : "No date column was chosen, so there are no periods to compare.";
  const waves = typeof periods === "string" ? [] : periods.names;
  const waveSize = waves.map(() => 0);
  const waveHits = waves.map(() => 0);
  if (typeof periods !== "string")
    for (let i = 0; i < N; i++) {
      const w = periods.period[i];
      if (w === 255) continue;
      waveSize[w]++;
      waveHits[w] += y[i];
    }
  const waveBase = waves.map((_, w) => (waveSize[w] ? waveHits[w] / waveSize[w] : 0));

  const inside = (rule: Rule) => {
    const bands = rule.combo.map((t) => traits[t].band);
    const out: number[] = [];
    for (let i = 0; i < N; i++) {
      let all = true;
      for (let k = 0; k < bands.length && all; k++) all = bands[k][i] >= rule.bands[k][0] && bands[k][i] <= rule.bands[k][1];
      if (all) out.push(i);
    }
    return out;
  };
  /** Joins neighbouring bands, and drops conditions, for as long as that makes the evidence stronger. */
  const widen = (start: Rule): Rule => {
    let rule = start;
    for (;;) {
      const moves: Pick<Rule, "combo" | "bands">[] = [];
      rule.combo.forEach((t, k) => {
        const [first, last] = rule.bands[k];
        const move = (to: [number, number]) => moves.push({ combo: rule.combo, bands: rule.bands.with(k, to) });
        if (traits[t].numeric && first > 1) move([first - 1, last]);
        if (traits[t].numeric && last < traits[t].labels.length) move([first, last + 1]);
        if (rule.combo.length > 1) moves.push({ combo: rule.combo.toSpliced(k, 1), bands: rule.bands.toSpliced(k, 1) });
      });
      let better = rule;
      for (const move of moves) {
        const members = inside({ ...rule, ...move });
        const size = members.length;
        if (size === N) continue;
        const hits = members.reduce((sum, i) => sum + y[i], 0);
        const score = (sign * (hits - size * base)) / Math.sqrt(size) / spread;
        if (score > better.score) better = { ...move, size, hits, score };
      }
      if (better === rule) return rule;
      rule = better;
    }
  };
  const describe = (rule: Rule) =>
    rule.combo.map((t, k) => {
      const [first, last] = rule.bands[k];
      const { name, labels, bounds } = traits[t];
      return first === last ? labels[first - 1] : `${name} ${range(bounds[first - 1][0], bounds[last - 1][1])}`;
    });
  const steady = (members: number[]) => {
    const size = waves.map(() => 0);
    const hits = waves.map(() => 0);
    if (typeof periods !== "string")
      for (const i of members) {
        const w = periods.period[i];
        if (w === 255) continue;
        size[w]++;
        hits[w] += y[i];
      }
    const judged = waves.map((_, w) => size[w] * Math.min(waveBase[w], 1 - waveBase[w]) >= JUDGE);
    return {
      rates: size.map((s, w) => (s ? hits[w] / s : 0)),
      judged: judged.filter(Boolean).length,
      stable: judged.every((ok, w) => !ok || sign * (hits[w] / size[w] - waveBase[w]) > 0),
    };
  };

  const taken = new Uint8Array(N);
  const chosen: { rule: Rule; members: number[]; steady: ReturnType<typeof steady> }[] = [];
  let dropped = 0;
  const ranked = rules.filter((r) => r.score > bar).sort((a, b) => b.score - a.score || a.combo.length - b.combo.length);
  // The people a rule adds must stand out on their own, or it is an old rule in new words.
  const adds = (members: number[]) => {
    let fresh = 0;
    let hits = 0;
    for (const i of members) if (!taken[i]) fresh++, (hits += y[i]);
    return fresh >= members.length / 2 && (sign * (hits - fresh * base)) / Math.sqrt(fresh) / spread >= 3;
  };
  for (const found of ranked.slice(0, 400)) {
    if (chosen.length === 6) break;
    if (!adds(inside(found))) continue;
    const rule = widen(found);
    const members = inside(rule);
    if (!adds(members)) continue;
    const held = steady(members);
    if (spec.dropUnstable && !held.stable) {
      dropped++;
      continue;
    }
    for (const i of members) taken[i] = 1;
    chosen.push({ rule, members, steady: held });
    yield null;
  }

  const top = new Uint8Array(N);
  for (const c of chosen.slice(0, 2)) for (const i of c.members) top[i] = 1;
  let picked = 0;
  let pickedReplies = 0;
  for (let i = 0; i < N; i++) if (top[i]) picked++, (pickedReplies += y[i]);
  const segments: Segment[] = chosen.map(({ rule, members, steady: held }) => ({
    parts: describe(rule),
    size: rule.size,
    replies: rule.hits,
    rate: rule.hits / rule.size,
    lift: rule.hits / rule.size / base,
    waveRates: held.rates,
    inPicked: members.reduce((n, i) => n + top[i], 0),
  }));
  const judged = chosen.filter((c) => c.steady.judged >= 2);
  const shaky = judged.filter((c) => !c.steady.stable);
  yield {
    stage: "waves",
    summary: !waves.length ? "no periods to compare" : !chosen.length ? "nothing to recheck" : `${judged.length - shaky.length} of ${judged.length} hold`,
  };

  // Rank the drivers
  const strength = traits.map((t, a) => {
    let mean = 0;
    let n = 0;
    const bands = t.labels.map((_, v) => {
      const { size, hits } = oneBand(a, v + 1);
      const log = Math.log((hits + 0.5) / P / ((size - hits + 0.5) / (N - P)));
      mean += size * log;
      n += size;
      return { size, log };
    });
    return n ? bands.reduce((sum, b) => sum + b.size * Math.abs(b.log - mean / n), 0) / n : 0;
  });
  const order = traits.map((_, a) => a).sort((a, b) => strength[b] - strength[a]);
  const drivers = order.map((a) => ({ name: traits[a].name, strength: strength[a] }));
  yield { stage: "drivers", summary: `top: ${drivers[0].name}` };

  // Hand it to the reviewer
  const checks: CheckRow[] = [];
  const add = (id: TestId, status: Status | boolean, severity: CheckRow["severity"], evidence: string) =>
    checks.push({ id, status: status === true ? "pass" : status === false ? "fail" : status, severity, evidence });
  const none = "No group was reported, so there is nothing to check.";

  let recount = 0;
  for (let i = 0; i < table.rows; i++) if (known[outcome.codes[i]] && isYes[outcome.codes[i]]) recount++;
  const silent = waves.filter((_, w) => waveSize[w] * base >= 20 && waveHits[w] === 0);
  const left = table.rows - N;
  add(
    "base",
    recount === P && !silent.length,
    "major",
    silent.length
      ? `${list(silent)} ${silent.length === 1 ? "has" : "have"} no yes outcomes at all. The results may not be in yet.`
      : `${whole(recount)} yes from ${plural(N, "row")} is ${percent(base)}.${left ? ` ${plural(left, "row")} with no outcome ${left === 1 ? "was" : "were"} left out.` : ""}`,
  );

  // A leak splits yes from no almost perfectly, or has a value where nearly everyone is a yes.
  const leaks = traits
    .map((t, a) => {
      const bands = Array.from({ length: 8 }, (_, v) => oneBand(a, v)).filter((b) => b.size > 0);
      bands.sort((p, q) => q.hits / q.size - p.hits / p.size);
      let hits = 0;
      let misses = 0;
      let gap = 0;
      for (const b of bands) {
        hits += b.hits / P;
        misses += (b.size - b.hits) / (N - P);
        gap = Math.max(gap, hits - misses);
      }
      const certain = base < 0.5 && bands.some((b) => b.size >= ENOUGH && b.hits / b.size > 0.9);
      return { name: t.name, gap, found: gap > 0.9 || certain };
    })
    .filter((l) => l.found)
    .sort((a, b) => b.gap - a.gap)
    .map((l) => l.name);
  add(
    "leak",
    !leaks.length,
    "blocker",
    leaks.length
      ? `${list(leaks.map((l) => `“${l}”`))} ${leaks.length === 1 ? "predicts" : "each predict"} the outcome almost perfectly. ${leaks.length === 1 ? "Is it" : "Are they"} only known afterwards?`
      : "No trait predicts the outcome suspiciously well.",
  );

  const stray = traits.filter((t) => t.numeric).map((t) => ({ name: t.name, codes: strayCodes(t.column, spec.missing) }));
  const strayed = stray.filter((s) => s.codes.length);
  const strayValues = [...new Set(strayed.flatMap((s) => s.codes))].sort((a, b) => a - b);
  add(
    "codes",
    !strayed.length,
    "blocker",
    strayed.length
      ? `${list(strayed.map((s) => `“${s.name}”`))} ${strayed.length === 1 ? "contains" : "contain"} ${list(strayValues.map(String))}, far from every other value. That usually means “missing”.`
      : spec.missing.length
        ? `${list(spec.missing.map(String))} ${spec.missing.length === 1 ? "is" : "are"} treated as missing. No other odd codes were found.`
        : "No odd codes such as 999 were found.",
  );

  const twins: [number, number][] = [];
  for (let a = 0; a < traits.length; a++)
    for (let b = a + 1; b < traits.length; b++) if (alike(traits[a], traits[b], rows, spec.missing)) twins.push([a, b]);
  add(
    "copies",
    !twins.length,
    "major",
    twins.length
      ? `${twins.length === 1 ? "One pair of traits is a near copy" : `${twins.length} pairs of traits are near copies`}, such as “${traits[twins[0][0]].name}” and “${traits[twins[0][1]].name}”.`
      : "No two traits say the same thing.",
  );
  yield null;

  if (!eligible.length)
    add("size", false, "blocker", `No group is large enough. At this rate a group needs ${whole(least)} people to be judged, and the file has ${whole(N)}.`);
  else if (!segments.length) add("size", "skipped", "blocker", none);
  else {
    const small = Math.min(...segments.map((s) => s.size));
    add("size", true, "blocker", `The smallest group has ${whole(small)} people. The minimum here is ${whole(least)}.`);
  }

  if (typeof periods === "string") add("waves", "skipped", "blocker", periods);
  else if (!segments.length) add("waves", "skipped", "blocker", none);
  else if (!judged.length) add("waves", "skipped", "blocker", "The groups are too small to judge in each period on their own.");
  else {
    const side = low ? "below" : "above";
    const unjudged = chosen.length - judged.length;
    add(
      "waves",
      !shaky.length,
      "blocker",
      (shaky.length
        ? `${shaky.length} of ${plural(judged.length, "group")} ${shaky.length === 1 ? "crosses" : "cross"} to the wrong side of the base rate in at least one period.`
        : `${judged.length === 1 ? "The group stays" : judged.length === 2 ? "Both groups stay" : `All ${judged.length} groups stay`} ${side} the base rate in every period large enough to judge.`) +
        (unjudged ? ` ${plural(unjudged, "group")} ${unjudged === 1 ? "was" : "were"} too small to judge.` : "") +
        (dropped ? ` ${plural(dropped, "unstable rule was", "unstable rules were")} dropped.` : ""),
    );
  }

  if (!segments.length) add("drv", "skipped", "major", none);
  else if (traits.length <= 5) add("drv", "skipped", "major", `There are only ${traits.length} traits, so every rule would pass this.`);
  else {
    const hit = chosen[0].rule.combo.find((t) => order.indexOf(t) < 5);
    add(
      "drv",
      hit !== undefined,
      "major",
      hit === undefined ? "The top rule uses none of the five strongest traits." : `The top rule uses “${traits[hit].name}”, one of the five strongest traits.`,
    );
  }

  const report = writeReport({ people: N, baseRate: base, replies: P, spec, segments, waves });
  if (!segments.length) add("report", "skipped", "major", none);
  else add("report", reportAgrees(report, segments, P, N), "major", "Every rate in the report was worked out again from its own counts, and compared with the tables.");

  if (segments.length < 2) add("overlap", "skipped", "major", segments.length ? "Only one group, so nothing overlaps." : none);
  else
    add(
      "overlap",
      true,
      "major",
      `The top two hold ${whole(picked)} different people${picked < segments[0].size + segments[1].size ? `, not ${whole(segments[0].size + segments[1].size)}` : ", with no overlap"}.`,
    );

  const which = segments.length === 1 ? "this group" : "the top two";
  if (!segments.length) add("cost", "skipped", "major", none);
  else
    add(
      "cost",
      true,
      "major",
      low
        ? `Skipping ${which} would also lose ${whole(pickedReplies)} of the ${whole(P)} yes outcomes.`
        : `Reaching only ${which} would find ${whole(pickedReplies)} of the ${whole(P)} yes outcomes and miss the rest.`,
    );

  if (!eligible.length) add("luck", "skipped", "blocker", "No group was large enough to test.");
  else
    add(
      "luck",
      matched < allowed && segments.length > 0,
      "blocker",
      segments.length || matched >= allowed
        ? `Outcomes were shuffled ${shuffles} times. Random data matched the best rule ${plural(matched, "time")}.`
        : "No stable rule was left that beats shuffled data.",
    );
  yield { stage: "review", summary: `${checks.filter((c) => c.status === "pass").length} of ${checks.filter((c) => c.status !== "skipped").length} passed` };

  let fix: OwnFix | null = null;
  if (leaks.length)
    fix = { label: `Ban ${leaks.length === 1 ? `“${leaks[0]}”` : `${leaks.length} columns`} and run again`, change: { banned: [...spec.banned, ...leaks] } };
  else if (strayed.length)
    fix = { label: `Mark ${list(strayValues.map(String))} as missing and run again`, change: { missing: [...spec.missing, ...strayValues].sort((a, b) => a - b) } };
  else if (twins.length) {
    const weaker = new Set<number>();
    for (const [a, b] of twins) if (!weaker.has(a) && !weaker.has(b)) weaker.add(strength[a] < strength[b] ? a : b);
    fix = {
      label: "Keep one of each pair and run again",
      change: { banned: [...spec.banned, ...[...weaker].map((t) => traits[t].name)] },
    };
  } else if (shaky.length) fix = { label: "Drop unstable rules and run again", change: { dropUnstable: true } };

  return {
    source: "own",
    spec,
    people: N,
    replies: P,
    baseRate: base,
    direction: spec.direction,
    waves,
    waveBase,
    segments,
    picked,
    pickedReplies,
    drivers,
    checks,
    rulesTested: rules.length,
    shuffles: luck.length,
    shufflesThatMatched: matched,
    sensitive: traits.map((t) => t.name).filter((name) => PERSONAL.test(name.replaceAll("_", " "))),
    fix,
    report,
  };
}

/** Numbers: correlation above 0.95. Words: knowing one tells you the other almost every time. */
function alike(a: Trait, b: Trait, rows: Uint32Array, missing: number[]): boolean {
  if (a.numeric !== b.numeric) return false;
  const step = Math.max(1, Math.floor(rows.length / 20_000));
  if (a.numeric) {
    const read = (t: Trait) => t.column.dict.map((v) => (missing.includes(toNumber(v)) ? NaN : toNumber(v)));
    const [av, bv] = [read(a), read(b)];
    let n = 0, x = 0, y = 0, xx = 0, yy = 0, xy = 0;
    for (let r = 0; r < rows.length; r += step) {
      const p = av[a.column.codes[rows[r]]];
      const q = bv[b.column.codes[rows[r]]];
      if (Number.isNaN(p) || Number.isNaN(q)) continue;
      n++; x += p; y += q; xx += p * p; yy += q * q; xy += p * q;
    }
    return n > 50 && Math.abs((n * xy - x * y) / Math.sqrt((n * xx - x * x) * (n * yy - y * y))) > 0.95;
  }
  const table = new Uint32Array(64);
  let n = 0;
  for (let r = 0; r < rows.length; r += step)
    if (a.band[r] && b.band[r]) table[(a.band[r] << 3) + b.band[r]]++, n++;
  if (n < 50) return false;
  const sums = (row: boolean) =>
    Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j) => table[row ? (i << 3) + j : (j << 3) + i]));
  // Guessing the commonest partner must be right 95% of the time, and far better than guessing blind.
  const guess = (lines: number[][]) => {
    const right = lines.reduce((sum, l) => sum + Math.max(...l), 0) / n;
    const blind = Math.max(...lines[0].map((_, j) => lines.reduce((sum, l) => sum + l[j], 0))) / n;
    return right > 0.95 && (right - blind) / (1 - blind || 1) > 0.8;
  };
  return guess(sums(true)) && guess(sums(false));
}

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decode, FileProblem, parseCsv } from "./csv.ts";
import { runOwn } from "./engine.ts";
import { profileTable, strayCodes, toDay, toNumber } from "./profile.ts";
import { reportAgrees } from "./report.ts";
import type { OwnSpec, OwnView } from "./types.ts";

function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Person { x: number; z: number; city: string; tier: string; w: number; n: number; m: number }
/** A made-up file whose answer is known, because the chance function is given. */
function file(
  seed: number,
  chance: (p: Person) => number,
  { rows = 12_000, extra = () => ({}) }: { rows?: number; extra?: (p: Person, yes: boolean, r: () => number) => Record<string, string | number> } = {},
) {
  const r = random(seed);
  const lines: string[] = [];
  for (let i = 0; i < rows; i++) {
    const p: Person = { x: Math.floor(r() * 100), z: Math.floor(r() * 50), city: "ABCD"[Math.floor(r() * 4)], tier: r() < 0.5 ? "gold" : "blue", w: i % 3, n: Math.floor(r() * 900), m: Math.floor(r() * 3) };
    const yes = r() < chance(p);
    const row = { x: p.x, z: p.z, city: p.city, tier: p.tier, n: p.n, m: p.m, sent: `2026-0${p.w + 1}-10`, ...extra(p, yes, r), bought: yes ? 1 : 0 };
    if (!i) lines.push(Object.keys(row).join(","));
    lines.push(Object.values(row).join(","));
  }
  return parseCsv(lines.join("\n"));
}
function run(table: ReturnType<typeof parseCsv>, change: Partial<OwnSpec> = {}): OwnView {
  const profile = profileTable(table);
  const steps = runOwn(table, { ...profile.guess, ...change }, profile);
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
  }
}
const check = (view: OwnView, id: string) => view.checks.find((c) => c.id === id)!;
const failed = (view: OwnView) => view.checks.filter((c) => c.status === "fail").map((c) => c.id);

test("finds a planted low group and a planted high group", () => {
  const chance = (p: Person) => (p.city === "B" && p.tier === "gold" ? 0.01 : p.x >= 80 && p.city === "C" ? 0.3 : 0.08);
  const table = file(1, chance);
  const low = run(table);
  assert.deepEqual(low.segments[0].parts.toSorted(), ["city: B", "tier: gold"]);
  assert.deepEqual(failed(low), []);
  const high = run(table, { direction: "high" });
  assert.equal(high.segments[0].parts.length, 2);
  assert.match(high.segments[0].parts.join(), /x (79|80|81) to 99/);
  assert.match(high.segments[0].parts.join(), /city: C/);
  assert.ok(high.segments[0].lift > 2.5);
  assert.deepEqual(failed(high), []);
});

test("still works when a yes is the common outcome", () => {
  const view = run(file(2, (p) => (p.city === "A" && p.tier === "blue" ? 0.7 : 0.92)));
  assert.deepEqual(view.segments[0].parts.toSorted(), ["city: A", "tier: blue"]);
  assert.deepEqual(failed(view), []);
});

test("reports nothing in files with no pattern, about 19 times in 20", () => {
  let fooled = 0;
  for (let seed = 0; seed < 60; seed++) if (run(file(500 + seed, () => 0.06, { rows: 4000 }), { direction: seed % 2 ? "low" : "high" }).segments.length) fooled++;
  assert.ok(fooled <= 8, `${fooled} of 60`);
});

test("counts agree with a plain recount of the file", () => {
  const table = file(3, (p) => (p.city === "B" ? 0.02 : 0.08));
  const view = run(table);
  const col = (n: string) => table.columns.find((c) => c.name === n)!;
  const [city, bought] = [col("city"), col("bought")];
  let size = 0, hits = 0;
  for (let i = 0; i < table.rows; i++) if (city.dict[city.codes[i]] === "B") size++, (hits += Number(bought.dict[bought.codes[i]]));
  const found = view.segments.find((s) => s.parts.join() === "city: B")!;
  assert.deepEqual([found.size, found.replies], [size, hits]);
});

test("catches a leaked value, and a column only filled in for a yes", () => {
  const status = run(file(4, () => 0.06, { extra: (_, yes) => ({ status: yes ? "approved" : "none" }) }));
  assert.equal(check(status, "leak").status, "fail");
  assert.deepEqual(status.fix?.change.banned, ["status"]);
  const filled = run(file(5, () => 0.06, { extra: (_, yes, r) => ({ loan: yes ? Math.floor(r() * 5000) : "" }) }));
  assert.equal(check(filled, "leak").status, "fail");
  const days = run(file(6, () => 0.06, { extra: (_, yes, r) => ({ days: yes ? 1 + Math.floor(r() * 20) : 0 }) }));
  assert.equal(check(days, "leak").status, "fail");
});

test("catches missing codes that were left in, and the fix clears them", () => {
  const table = file(7, () => 0.06, { extra: (_, __, r) => ({ score: r() < 0.06 ? 999 : Math.floor(r() * 100) }) });
  assert.deepEqual(profileTable(table).guess.missing, [999]);
  const view = run(table, { missing: [] });
  assert.equal(check(view, "codes").status, "fail");
  assert.equal(check(run(table, view.fix!.change), "codes").status, "pass");
});

test("does not mistake ordinary large values for codes", () => {
  const table = file(8, () => 0.06);
  assert.deepEqual(strayCodes(table.columns.find((c) => c.name === "n")!), []);
  assert.deepEqual(strayCodes(table.columns.find((c) => c.name === "x")!), []);
});

test("catches near copies, in numbers and in words", () => {
  const view = run(file(9, () => 0.06, { extra: (p, _, r) => ({ x2: p.x + Math.floor(r() * 3), town: `Town ${p.city}` }) }));
  assert.equal(check(view, "copies").status, "fail");
  assert.match(check(view, "copies").evidence, /^2 pairs/);
  assert.equal(check(run(file(9, () => 0.06)), "copies").status, "pass");
});

test("catches a group that flips in one period, and the fix drops it", () => {
  const table = file(10, (p) => (p.city === "B" ? (p.w === 2 ? 0.11 : 0.005) : 0.08));
  const view = run(table);
  assert.equal(check(view, "waves").status, "fail");
  assert.ok(!failed(run(table, view.fix!.change)).includes("waves"));
});

test("says so when it cannot judge", () => {
  const noDate = run(file(11, (p) => (p.city === "B" ? 0.01 : 0.08)), { date: null });
  assert.equal(check(noDate, "waves").status, "skipped");
  const tiny = run(file(12, () => 0.03, { rows: 300 }));
  assert.equal(check(tiny, "size").status, "fail");
  assert.equal(tiny.segments.length, 0);
});

test("the top two are counted once each, and the report matches the tables", () => {
  const view = run(file(13, (p) => (p.city === "B" ? 0.02 : p.x < 20 ? 0.02 : 0.09)));
  const [a, b] = view.segments;
  assert.ok(view.picked < a.size + b.size && view.picked > Math.max(a.size, b.size));
  assert.equal(a.inPicked, a.size);
  assert.ok(reportAgrees(view.report, view.segments, view.replies, view.people));
  assert.ok(!reportAgrees(view.report.replace(/([\d.]+)x the/, "9.99x the"), view.segments, view.replies, view.people));
});

test("reads awkward CSV files", () => {
  const body = Array.from({ length: 120 }, (_, i) => `"Smith, ""J"" ${i}";${i};"two\nlines"`).join("\r\n");
  const t = parseCsv(`\uFEFFname;n;n\r\n${body}\r\n\r\n`);
  assert.equal(t.rows, 120);
  assert.deepEqual(t.columns.map((c) => c.name), ["name", "n", "n (2)"]);
  assert.equal(t.columns[0].dict[0], 'Smith, "J" 0');
  assert.equal(t.columns[2].dict[0], "two\nlines");
  assert.throws(() => parseCsv(""), FileProblem);
  assert.throws(() => parseCsv("a,b,c\n1,2,3"), FileProblem);
  assert.throws(() => parseCsv(`a,b,c\n"open,2,3\n${"1,2,3\n".repeat(200)}`), FileProblem);
  assert.throws(() => decode(new Uint8Array([0x50, 0x4b, 3, 4])), FileProblem);
  assert.equal(decode(new Uint8Array([0x63, 0x61, 0x66, 0xe9])), "café");
});

test("reads numbers and dates the way people write them", () => {
  assert.deepEqual(["1,200", "-3.5", "£40", "12%", "₹1,00,000", "", "1-2", "abc"].map(toNumber), [1200, -3.5, 40, 12, 100000, NaN, NaN, NaN]);
  assert.equal(toDay("2026-02-03", false), toDay("03/02/2026", false));
  assert.equal(toDay("02/03/2026", true), toDay("3 Feb 2026", false));
  assert.ok(Number.isNaN(toDay("31/02/2026", false)));
});

test("never guesses an outcome that has only one value", () => {
  const table = parseCsv("a,b,bought\n" + Array.from({ length: 200 }, (_, i) => `${i % 90},${i % 7},1`).join("\n"));
  assert.equal(profileTable(table).guess.outcome, "b");
});

test("the sample file: caught first, clean once fixed", () => {
  const table = parseCsv(decode(readFileSync(new URL("../../../public/sample-gym-offer.csv", import.meta.url))));
  const { guess } = profileTable(table);
  assert.deepEqual([guess.outcome, guess.yes, guess.date, guess.missing], ["joined", "yes", "mail_date", [999]]);
  const first = run(table);
  assert.deepEqual(failed(first), ["leak"]);
  const low = run(table, first.fix!.change);
  assert.deepEqual(failed(low), []);
  assert.match(low.segments[0].parts.join(), /distance_km.*opened_last_email: no|opened_last_email: no.*distance_km/);
  const high = run(table, { ...first.fix!.change, direction: "high" });
  assert.deepEqual(failed(high), []);
  assert.match(high.segments[0].parts.join(), /past_plan: Off-peak/);
});

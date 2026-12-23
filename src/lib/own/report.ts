import type { OwnSpec, Segment } from "./types.ts";

const whole = (x: number) => x.toLocaleString("en");
const percent = (x: number) => `${(100 * x).toFixed(2)}%`;

/** The written report is its own piece of text, so the reviewer can check it against the tables. */
export function writeReport(r: {
  people: number;
  replies: number;
  baseRate: number;
  spec: OwnSpec;
  segments: Segment[];
  waves: string[];
}): string {
  const { spec } = r;
  const yes = spec.yes === null ? "filled in" : `“${spec.yes}”`;
  const lines = [
    "SETTINGS",
    `Outcome: ${spec.outcome} is ${yes}`,
    `Looking for: groups ${spec.direction === "low" ? "least" : "most"} likely to be a yes`,
    `Date column: ${spec.date ?? "none"}`,
    `Banned columns: ${spec.banned.join(", ") || "none"}`,
    `Codes treated as missing: ${spec.missing.join(", ") || "none"}`,
    `Smallest group: ${spec.minPercent}% of everyone`,
    "",
    "BASE RATE",
    `${whole(r.replies)} of ${whole(r.people)} people, ${percent(r.baseRate)}`,
    "",
    "GROUPS, STRONGEST EVIDENCE FIRST",
  ];
  if (!r.segments.length) lines.push("No reliable group was found.");
  r.segments.forEach((s, i) => {
    lines.push(`${i + 1}. ${s.parts.join(" AND ")}`);
    lines.push(`   ${whole(s.replies)} of ${whole(s.size)} people, ${percent(s.rate)}, ${s.lift.toFixed(2)}x the base rate`);
    if (r.waves.length) lines.push(`   By period: ${r.waves.map((w, k) => `${w} ${percent(s.waveRates[k])}`).join("; ")}`);
  });
  return lines.join("\n");
}

/** Works every rate and lift out again from the counts printed beside it. */
export function reportAgrees(report: string, segments: Segment[], replies: number, people: number): boolean {
  const printed = [...report.matchAll(/^ {3}([\d,]+) of ([\d,]+) people, ([\d.]+)%, ([\d.]+)x the base rate$/gm)];
  const number = (text: string) => Number(text.replaceAll(",", ""));
  return (
    printed.length === segments.length &&
    printed.every(([, hits, size, rate, lift], i) => {
      const real = number(hits) / number(size);
      return (
        number(hits) === segments[i].replies &&
        number(size) === segments[i].size &&
        Math.abs(100 * real - Number(rate)) < 0.0051 &&
        Math.abs(real / (replies / people) - Number(lift)) < 0.0051
      );
    })
  );
}

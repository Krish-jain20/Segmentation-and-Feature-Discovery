import type { FaultId, RunResult, StageId, TestId, Verdict } from "@engine";

export const STAGE_NAMES: Record<StageId, string> = {
  spec: "Write the brief",
  cuts: "Cut on one trait",
  combos: "Combine the traits",
  waves: "Recheck each mailing",
  drivers: "Rank the drivers",
  review: "Hand it to the reviewer",
};

/** The mistake that trips each test, where the demo has one. */
export const PLANT: Partial<Record<TestId, FaultId>> = {
  leak: "leak",
  codes: "codes",
  copies: "copies",
  waves: "unstable",
  report: "typo",
  luck: "noise",
};

export const percent = (x: number) => `${(100 * x).toFixed(2)}%`;
export const whole = (x: number) => x.toLocaleString("en");
export const times = (x: number) => `${x.toFixed(2)}×`;

/**
 * People in the top two segments, each counted once. The engine reports this
 * only inside the overlap check's evidence. Segment sizes are never added up.
 */
export function peopleToSkip(result: RunResult): number {
  if (result.segments.length === 0) return 0;
  if (result.segments.length === 1) return result.segments[0].size;
  const evidence = result.checks.find((c) => c.id === "overlap")?.evidence ?? "";
  const match = evidence.match(/hold ([\d,]+) different people/);
  if (!match) throw new Error("The overlap evidence no longer states a count");
  return Number(match[1].replaceAll(",", ""));
}

export function verdictLine(result: RunResult, verdict: Verdict): string {
  const failed = result.checks.filter((c) => !c.passed);
  if (verdict === "Approve") return "It survived every check, and a person has signed it off.";
  if (failed.length === 0)
    return "The numbers hold up. Before anyone uses this, a person still has to clear it for fair lending.";
  if (result.fault === "noise" && failed.some((c) => c.id === "luck"))
    return "The rules look convincing, but random data does just as well. The right move is to stop here.";
  return `${failed.length === 1 ? "One check" : `${failed.length} checks`} failed. The reason is at the top of the list.`;
}

import type { FaultId, RunResult, StageId, TestId, Verdict } from "@engine";
import type { OwnView, Segment, View } from "./own/types";

export const STAGE_MS = 350;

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

export interface LogEntry {
  n: number;
  label: string;
  view: View | OwnView;
  /** Shown on the receipt of an example run. */
  seed?: number;
  /** Rules shared with the run before. Null on the first run. */
  same: number | null;
  verdict: Verdict;
}

export const percent = (x: number) => `${(100 * x).toFixed(2)}%`;
export const whole = (x: number) => x.toLocaleString("en");
export const times = (x: number) => `${x.toFixed(2)}×`;
export const ruleName = (segment: Segment) => segment.parts.join(", ");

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

/** Puts an example run in the same shape as a run on the visitor's own file. */
export function exampleView(result: RunResult): View {
  return {
    source: "example",
    people: result.people,
    baseRate: result.baseRate,
    direction: "low",
    waves: result.waves,
    waveBase: result.waves.map(() => result.baseRate),
    segments: result.segments.map((s, i) => ({
      parts: s.name.split(/, (?!bureau )/),
      size: s.size,
      replies: s.replies,
      rate: s.rate,
      lift: s.lift,
      waveRates: s.waveRates,
      inPicked: i < 2 ? s.size : null,
    })),
    picked: peopleToSkip(result),
    drivers: result.drivers,
    checks: result.checks.map((c) => ({ id: c.id, status: c.passed ? "pass" : "fail", severity: c.severity, evidence: c.evidence })),
    rulesTested: result.rulesTested,
    shuffles: 100,
    shufflesThatMatched: result.shufflesThatMatched,
  };
}

const failures = (view: View) => view.checks.filter((c) => c.status === "fail");
const skipped = (view: View, id: TestId) => view.checks.some((c) => c.id === id && c.status === "skipped");

/** The engine's own rule, plus two for real files: no group means no, and an unchecked rule is never a plain yes. */
export function decideView(view: View, signedOff: boolean): Verdict {
  const failed = failures(view);
  if (!view.segments.length || failed.some((c) => c.severity === "blocker")) return "Reject";
  return failed.length || !signedOff || skipped(view, "waves") ? "Approve with changes" : "Approve";
}

export function verdictLine(view: View, verdict: Verdict, fault?: FaultId): string {
  const failed = failures(view);
  if (verdict === "Approve") return "It survived every check, and a person has signed it off.";
  if (view.source === "own" && !view.segments.length && !failed.some((c) => c.id === "leak" || c.id === "codes"))
    return failed.some((c) => c.id === "size")
      ? "This file is too small to say anything reliable. More rows would help."
      : "No group in this file stands out from chance. The right move is to stop here.";
  if (failed.length === 0)
    return skipped(view, "waves")
      ? "The numbers hold up, but nothing shows they last. A date column, or larger groups, would let the reviewer check."
      : "The numbers hold up. Before anyone uses this, a person still has to clear it for fair lending.";
  if (fault === "noise" && failed.some((c) => c.id === "luck"))
    return "The rules look convincing, but random data does just as well. The right move is to stop here.";
  return `${failed.length === 1 ? "One check" : `${failed.length} checks`} failed. The reason is at the top of the list.`;
}

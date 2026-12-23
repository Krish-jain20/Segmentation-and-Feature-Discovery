import type { StageId, TestId } from "@engine";

export type Direction = "low" | "high";

export interface Segment {
  /** One entry per condition, in plain words. */
  parts: string[];
  size: number;
  replies: number;
  rate: number;
  lift: number;
  waveRates: number[];
  /** How many of its people are also in the top two. Null when the engine does not say. */
  inPicked: number | null;
}

export type Status = "pass" | "fail" | "skipped";

export interface CheckRow {
  id: TestId;
  status: Status;
  severity: "blocker" | "major";
  evidence: string;
}

/** What the page draws, whichever engine it came from. */
export interface View {
  source: "example" | "own";
  people: number;
  baseRate: number;
  direction: Direction;
  waves: string[];
  /** The base rate inside each period. */
  waveBase: number[];
  segments: Segment[];
  /** People in the top two segments, each counted once. */
  picked: number;
  drivers: { name: string; strength: number }[];
  checks: CheckRow[];
  rulesTested: number;
  shuffles: number;
  shufflesThatMatched: number;
}

export interface OwnSpec {
  outcome: string;
  /** The value that counts as a yes. Null means any value does, and blank is a no. */
  yes: string | null;
  date: string | null;
  banned: string[];
  /** Numbers that really mean "unknown". */
  missing: number[];
  direction: Direction;
  /** Smallest group worth reporting, as a percentage of everyone. */
  minPercent: number;
  dropUnstable: boolean;
}

export interface OwnFix {
  label: string;
  change: Partial<OwnSpec>;
}

export interface OwnView extends View {
  source: "own";
  spec: OwnSpec;
  /** Replies among the top two segments, each person counted once. */
  pickedReplies: number;
  replies: number;
  /** Traits whose names suggest age, race, sex or place. For a person to look at. */
  sensitive: string[];
  fix: OwnFix | null;
  report: string;
}

export type ColumnKind = "number" | "text" | "date" | "unusable";

export interface ColumnProfile {
  name: string;
  kind: ColumnKind;
  distinct: number;
  blanks: number;
  /** Every value when there are few of them, commonest first. Otherwise empty. */
  values: string[];
  /** Why the column cannot or should not be a trait. */
  note: string | null;
}

export interface Profile {
  rows: number;
  columns: ColumnProfile[];
  /** Best guess at the settings. The visitor confirms or corrects every one. */
  guess: OwnSpec;
}

export type OwnStage = { stage: StageId; summary: string };

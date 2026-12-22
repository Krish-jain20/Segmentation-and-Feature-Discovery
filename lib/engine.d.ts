export type StageId = 'spec' | 'cuts' | 'combos' | 'waves' | 'drivers' | 'review';
export type FaultId = 'none' | 'leak' | 'codes' | 'copies' | 'unstable' | 'typo' | 'noise';
export type TestId = 'base' | 'leak' | 'codes' | 'copies' | 'size' | 'waves' | 'drv' | 'report' | 'overlap' | 'cost' | 'luck' | 'fair';
export type Verdict = 'Reject' | 'Approve with changes' | 'Approve';
export interface RunOptions { seed?: number; fault?: FaultId; dropUnstable?: boolean }
export interface Segment { name: string; size: number; replies: number; rate: number; lift: number; waveRates: number[]; stable: boolean }
export interface Check { id: TestId; passed: boolean; severity: 'blocker' | 'major'; evidence: string }
export interface RunResult {
  seed: number; fault: FaultId; people: number; waves: string[]; baseRate: number; rulesTested: number;
  shufflesThatMatched: number; segments: Segment[]; drivers: { name: string; strength: number }[]; checks: Check[];
}
export const STAGES: StageId[];
export const FAULTS: { id: FaultId; label: string; explain: string; fix: string | null }[];
export const TESTS: { id: TestId; name: string; catches: string; decides: string }[];
export function runPipeline(options?: RunOptions, onStage?: (id: StageId, summary: string) => void): RunResult;
export function verdict(result: RunResult, signedOff: boolean): Verdict;
export function nextRun(result: RunResult): RunOptions | null;

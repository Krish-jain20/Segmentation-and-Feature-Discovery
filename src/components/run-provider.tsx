"use client";

import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  FAULTS,
  STAGES,
  nextRun,
  verdict as decide,
  type FaultId,
  type RunOptions,
  type RunResult,
  type StageId,
  type Verdict,
} from "@engine";

const STAGE_MS = 350;
const LOG_LENGTH = 8;

export type Summaries = Partial<Record<StageId, string>>;

export interface LogEntry {
  n: number;
  label: string;
  result: RunResult;
  /** Rules shared with the run before. Null on the first run. */
  same: number | null;
  verdict: Verdict;
}

interface RunState {
  fault: FaultId;
  running: boolean;
  failedToRun: boolean;
  /** The last finished run. It stays on screen while the next one works. */
  result: RunResult;
  summaries: Summaries;
  signedOff: boolean;
  verdict: Verdict;
  log: LogEntry[];
  /** What the fix button would run, or null when there is nothing to fix. */
  fix: { label: string; options: RunOptions } | null;
  setSignedOff: (value: boolean) => void;
  choose: (fault: FaultId) => void;
  rerun: () => void;
  newData: () => void;
  applyFix: () => void;
}

const RunContext = createContext<RunState | null>(null);

export function useRun() {
  const value = useContext(RunContext);
  if (!value) throw new Error("useRun needs a RunProvider above it");
  return value;
}

const labelFor = (result: RunResult, dropped: boolean) =>
  FAULTS.find((f) => f.id === result.fault)!.label + (dropped ? ", unstable rules dropped" : "");

export function RunProvider({
  initial,
  children,
}: {
  initial: { result: RunResult; summaries: Summaries };
  children: ReactNode;
}) {
  const [result, setResult] = useState(initial.result);
  const [summaries, setSummaries] = useState(initial.summaries);
  const [fault, setFault] = useState<FaultId>(initial.result.fault);
  const [running, setRunning] = useState(false);
  const [failedToRun, setFailedToRun] = useState(false);
  const [signedOff, setSignedOff] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([
    {
      n: 1,
      label: labelFor(initial.result, false),
      result: initial.result,
      same: null,
      verdict: decide(initial.result, false),
    },
  ]);
  const seed = useRef(initial.result.seed);
  const worker = useRef<Worker | null>(null);
  const signed = useRef(signedOff);
  signed.current = signedOff;
  const runId = useRef(0);

  useEffect(() => () => worker.current?.terminate(), []);

  const run = useCallback((options: RunOptions) => {
    // Starting again throws away whatever the last run was still doing.
    const id = ++runId.current;
    const stale = () => id !== runId.current;
    worker.current?.terminate();
    const current = new Worker(new URL("../lib/engine.worker.ts", import.meta.url), { type: "module" });
    worker.current = current;

    setFault(options.fault ?? "none");
    setSummaries({});
    setFailedToRun(false);
    setRunning(true);

    const pace = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : STAGE_MS;
    let shown: Promise<void> = Promise.resolve();

    current.onmessage = ({ data }: MessageEvent<{ stage: StageId; summary: string } | { result: RunResult }>) => {
      shown = shown.then(async () => {
        if (stale()) return;
        if ("stage" in data) {
          await new Promise((resolve) => setTimeout(resolve, pace));
          if (!stale()) setSummaries((done) => ({ ...done, [data.stage]: data.summary }));
          return;
        }
        current.terminate();
        setResult(data.result);
        setRunning(false);
        setLog((entries) => {
          const names = data.result.segments.map((s) => s.name);
          const before = entries[0].result.segments.map((s) => s.name);
          const entry: LogEntry = {
            n: entries[0].n + 1,
            label: labelFor(data.result, options.dropUnstable ?? false),
            result: data.result,
            same: names.filter((name) => before.includes(name)).length,
            verdict: decide(data.result, signed.current),
          };
          const [last, ...older] = entries;
          return [entry, { ...last, verdict: decide(last.result, signed.current) }, ...older].slice(0, LOG_LENGTH);
        });
      });
    };
    current.onerror = () => {
      if (stale()) return;
      setRunning(false);
      setFailedToRun(true);
    };
    current.postMessage(options);
  }, []);

  const verdict = decide(result, signedOff);

  const value = useMemo<RunState>(() => {
    const next = result.checks.some((c) => !c.passed) ? nextRun(result) : null;
    const label = FAULTS.find((f) => f.id === result.fault)!.fix;
    const fix = next && label ? { label, options: next } : null;
    return {
      fault,
      running,
      failedToRun,
      result,
      summaries,
      signedOff,
      verdict,
      // Only the latest run can still change its verdict.
      log: log.map((entry, i) => (i === 0 ? { ...entry, verdict: decide(entry.result, signedOff) } : entry)),
      fix,
      setSignedOff,
      choose: (id) => run({ seed: seed.current, fault: id }),
      rerun: () => run({ seed: seed.current, fault }),
      newData: () => {
        seed.current = 1 + Math.floor(Math.random() * 1e6);
        run({ seed: seed.current, fault });
      },
      applyFix: () => fix && run(fix.options),
    };
  }, [fault, running, failedToRun, result, summaries, signedOff, verdict, log, run]);

  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
      <LazyMotion features={domAnimation} strict>
        <RunContext value={value}>{children}</RunContext>
      </LazyMotion>
    </MotionConfig>
  );
}

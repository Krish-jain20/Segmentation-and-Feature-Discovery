"use client";

import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  FAULTS,
  STAGES,
  nextRun,
  type FaultId,
  type RunOptions,
  type RunResult,
  type StageId,
  type Verdict,
} from "@engine";
import type { View } from "@/lib/own/types";
import { useOwn, type Own } from "@/lib/own/use-own";
import { decideView, exampleView, ruleName, STAGE_MS, verdictLine, type LogEntry } from "@/lib/result";

const LOG_LENGTH = 8;

export type Summaries = Partial<Record<StageId, string>>;

export type Mode = "example" | "own";

/** One run as the slip, the checks and the log see it, whichever data it came from. */
interface Desk {
  running: boolean;
  /** The last finished run. It stays on screen while the next one works. Null until a file has been run. */
  view: View | null;
  summaries: Summaries;
  signedOff: boolean;
  setSignedOff: (value: boolean) => void;
  verdict: Verdict | null;
  line: string;
  log: LogEntry[];
  /** What the fix button would do, or null when there is nothing to fix. */
  fix: { label: string; apply: () => void } | null;
  problem: string | null;
}

interface RunState extends Desk {
  mode: Mode;
  setMode: (mode: Mode) => void;
  /** The newest finished run, for the sections further down. Falls back to the example. */
  latest: View;
  latestSignedOff: boolean;
  own: Own;
  fault: FaultId;
  /** The example's own result. */
  result: RunResult;
  choose: (fault: FaultId) => void;
  rerun: () => void;
  newData: () => void;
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
  const [mode, setMode] = useState<Mode>("example");
  const own = useOwn();
  const example = useMemo(() => exampleView(result), [result]);
  const [log, setLog] = useState<LogEntry[]>(() => [
    {
      n: 1,
      label: labelFor(initial.result, false),
      seed: initial.result.seed,
      view: example,
      same: null,
      verdict: decideView(example, false),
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
        const view = exampleView(data.result);
        setLog((entries) => {
          const names = view.segments.map(ruleName);
          const before = entries[0].view.segments.map(ruleName);
          const entry: LogEntry = {
            n: entries[0].n + 1,
            label: labelFor(data.result, options.dropUnstable ?? false),
            seed: data.result.seed,
            view,
            same: names.filter((name) => before.includes(name)).length,
            verdict: decideView(view, signed.current),
          };
          const [last, ...older] = entries;
          return [entry, { ...last, verdict: decideView(last.view, signed.current) }, ...older].slice(0, LOG_LENGTH);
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

  const value = useMemo<RunState>(() => {
    const verdict = decideView(example, signedOff);
    const next = result.checks.some((c) => !c.passed) ? nextRun(result) : null;
    const label = FAULTS.find((f) => f.id === result.fault)!.fix;
    const desk: Desk =
      mode === "example"
        ? {
            running,
            view: example,
            summaries,
            signedOff,
            setSignedOff,
            verdict,
            line: verdictLine(example, verdict, result.fault),
            // Only the latest run can still change its verdict.
            log: log.map((entry, i) => (i === 0 ? { ...entry, verdict } : entry)),
            fix: next && label ? { label, apply: () => run(next) } : null,
            problem: failedToRun ? "That run stopped before it finished. Press Run the pipeline to try again." : null,
          }
        : {
            running: own.running,
            view: own.view,
            summaries: own.summaries,
            signedOff: own.signedOff,
            setSignedOff: own.setSignedOff,
            verdict: own.verdict,
            line: own.view && own.verdict ? verdictLine(own.view, own.verdict) : "",
            log: own.log,
            fix: own.view?.fix ? { label: own.view.fix.label, apply: () => own.run({ ...own.view!.spec, ...own.view!.fix!.change }) } : null,
            problem: own.profile ? own.problem : null,
          };
    return {
      ...desk,
      mode,
      setMode,
      latest: desk.view ?? example,
      latestSignedOff: desk.view ? desk.signedOff : signedOff,
      own,
      fault,
      result,
      choose: (id) => {
        setMode("example");
        run({ seed: seed.current, fault: id });
      },
      rerun: () => run({ seed: seed.current, fault }),
      newData: () => {
        seed.current = 1 + Math.floor(Math.random() * 1e6);
        run({ seed: seed.current, fault });
      },
    };
  }, [mode, own, example, fault, running, failedToRun, result, summaries, signedOff, log, run]);

  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
      <LazyMotion features={domAnimation} strict>
        <RunContext value={value}>{children}</RunContext>
      </LazyMotion>
    </MotionConfig>
  );
}

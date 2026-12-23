"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { StageId, Verdict } from "@engine";
import { decideView, ruleName, STAGE_MS, type LogEntry } from "@/lib/result";
import { MAX_BYTES } from "./csv";
import type { OwnSpec, OwnView, Profile } from "./types";
import type { FromWorker, ToWorker } from "./worker";

const SAMPLE = "sample-gym-offer.csv";
const LOG_LENGTH = 8;

/** Says what is different about this run's settings, for the log. */
function changes(spec: OwnSpec, before: OwnSpec | null): string {
  if (!before) return "First settings";
  const out: string[] = [];
  const banned = spec.banned.filter((b) => !before.banned.includes(b));
  const allowed = before.banned.filter((b) => !spec.banned.includes(b));
  if (spec.outcome !== before.outcome || spec.yes !== before.yes) out.push(`Outcome is now ${spec.outcome}`);
  if (spec.direction !== before.direction) out.push(spec.direction === "low" ? "Now least likely" : "Now most likely");
  if (banned.length) out.push(`Banned ${banned.join(", ")}`);
  if (allowed.length) out.push(`Allowed ${allowed.join(", ")}`);
  if (spec.date !== before.date) out.push(spec.date ? `Periods from ${spec.date}` : "No periods");
  if (spec.missing.join() !== before.missing.join()) out.push(`Missing codes: ${spec.missing.join(", ") || "none"}`);
  if (spec.minPercent !== before.minPercent) out.push(`Smallest group ${spec.minPercent}%`);
  if (spec.dropUnstable && !before.dropUnstable) out.push("Unstable rules dropped");
  return out.join(". ") || "Same settings";
}

/** Everything about the visitor's own file. It lives in this tab's memory and nowhere else. */
export function useOwn() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [spec, setSpec] = useState<OwnSpec | null>(null);
  const [view, setView] = useState<OwnView | null>(null);
  const [summaries, setSummaries] = useState<Partial<Record<StageId, string>>>({});
  const [running, setRunning] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [signedOff, setSignedOff] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);
  const worker = useRef<Worker | null>(null);
  const job = useRef(0);
  const shown = useRef<Promise<void>>(Promise.resolve());
  const signed = useRef(false);
  signed.current = signedOff;

  useEffect(() => () => worker.current?.terminate(), []);

  const receive = useCallback((data: FromWorker) => {
    const stale = () => data.id !== job.current;
    const pace = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : STAGE_MS;
    shown.current = shown.current.then(async () => {
      if (stale()) return;
      if (data.kind === "profile") {
        setProfile(data.profile);
        setSpec(data.profile.guess);
        setReading(false);
      } else if (data.kind === "problem") {
        setProblem(data.message);
        setReading(false);
        setRunning(false);
      } else if (data.kind === "stage") {
        await new Promise((resolve) => setTimeout(resolve, pace));
        if (!stale()) setSummaries((done) => ({ ...done, [data.stage]: data.summary }));
      } else {
        const { view } = data;
        // A sign-off belongs to the result it was given for.
        const before = signed.current;
        setSignedOff(false);
        setView(view);
        setRunning(false);
        setLog((entries) => {
          const last = entries[0];
          const names = last?.view.segments.map(ruleName);
          const entry: LogEntry = {
            n: (last?.n ?? 0) + 1,
            label: changes(view.spec, last ? (last.view as OwnView).spec : null),
            view,
            same: names ? view.segments.filter((s) => names.includes(ruleName(s))).length : null,
            verdict: decideView(view, false),
          };
          const older = last ? [{ ...last, verdict: decideView(last.view, before) }, ...entries.slice(1)] : [];
          return [entry, ...older].slice(0, LOG_LENGTH);
        });
      }
    });
  }, []);

  const send = useCallback(
    (message: ToWorker) => {
      if (!worker.current) {
        worker.current = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
        worker.current.onmessage = ({ data }: MessageEvent<FromWorker>) => receive(data);
        worker.current.onerror = () => {
          worker.current?.terminate();
          worker.current = null;
          job.current++;
          setReading(false);
          setRunning(false);
          setProfile(null);
          setFileName(null);
          setProblem("This browser ran out of room for that file. Try a smaller sample of it.");
        };
      }
      worker.current.postMessage(message);
    },
    [receive],
  );

  const clear = useCallback(() => {
    job.current++;
    worker.current?.terminate();
    worker.current = null;
    setFileName(null);
    setProfile(null);
    setSpec(null);
    setView(null);
    setSummaries({});
    setLog([]);
    setSignedOff(false);
    setReading(false);
    setRunning(false);
    setProblem(null);
  }, []);

  const load = useCallback(
    (file: Blob, name: string) => {
      clear();
      if (file.size > MAX_BYTES) {
        setProblem(`That file is larger than ${MAX_BYTES / 1024 / 1024} MB. Try a random sample of its rows.`);
        return;
      }
      setFileName(name);
      setReading(true);
      send({ kind: "load", id: ++job.current, file });
    },
    [clear, send],
  );

  const loadSample = useCallback(async () => {
    clear();
    const id = ++job.current;
    setReading(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/${SAMPLE}`);
      if (!response.ok) throw new Error(String(response.status));
      const file = await response.blob();
      if (id === job.current) load(file, SAMPLE);
    } catch {
      if (id !== job.current) return;
      setReading(false);
      setProblem("The sample file didn’t load. Check your connection and try again.");
    }
  }, [clear, load]);

  const run = useCallback(
    (change: Partial<OwnSpec> = {}) => {
      if (!spec) return;
      const next = { ...spec, ...change };
      setSpec(next);
      setProblem(null);
      setSummaries({});
      setRunning(true);
      send({ kind: "run", id: ++job.current, spec: next });
    },
    [spec, send],
  );

  const change = useCallback((part: Partial<OwnSpec>) => setSpec((s) => s && { ...s, ...part, dropUnstable: false }), []);

  return useMemo(() => {
    const verdict: Verdict | null = view && decideView(view, signedOff);
    return {
      fileName,
      reading,
      profile,
      spec,
      view,
      summaries,
      running,
      problem,
      signedOff,
      verdict,
      /** The settings on screen are not the ones the result came from. */
      changed: Boolean(view && spec && JSON.stringify(view.spec) !== JSON.stringify(spec)),
      log: log.map((entry, i) => (i === 0 ? { ...entry, verdict: verdict! } : entry)),
      setSignedOff,
      load,
      loadSample,
      clear,
      run,
      change,
    };
  }, [fileName, reading, profile, spec, view, summaries, running, problem, signedOff, log, load, loadSample, clear, run, change]);
}

export type Own = ReturnType<typeof useOwn>;

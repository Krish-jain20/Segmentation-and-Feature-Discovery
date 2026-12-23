"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useRun } from "@/components/run-provider";
import { Button } from "@/components/ui/button";
import type { ColumnProfile, OwnSpec } from "@/lib/own/types";
import { whole } from "@/lib/result";
import { cn } from "@/lib/utils";

const FILLED = "\u0000filled";

export function OwnPanel() {
  const { own } = useRun();
  return own.profile && own.spec ? <Setup key={own.fileName} columns={own.profile.columns} spec={own.spec} /> : <FileDrop />;
}

/** A posting slot. The file goes in like a letter. */
function FileDrop() {
  const { own } = useRun();
  const [over, setOver] = useState(false);
  const take = (files: FileList | null) => files?.[0] && own.load(files[0], files[0].name);

  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <label
        data-over={over || own.reading || undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files);
        }}
        className="group relative flex min-h-[17rem] cursor-pointer pt-[8.25rem] flex-col items-center justify-end overflow-hidden rounded-[1.75rem] bg-raised px-6 pb-7 text-center has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink"
      >
        <input
          type="file"
          accept=".csv,.tsv,.txt,text/csv"
          onChange={(e) => {
            take(e.target.files);
            e.target.value = "";
          }}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
        <span aria-hidden className="absolute inset-x-0 top-0 mx-auto h-[6.25rem] w-40 overflow-hidden">
          <svg
            viewBox="-1 -1 82 58"
            className="absolute bottom-[-1.1rem] left-1/2 w-24 -translate-x-1/2 transition-transform duration-500 ease-post group-hover:translate-y-3 group-data-over:translate-y-12 motion-reduce:transition-none"
            fill="var(--page)"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinejoin="round"
          >
            <path d="M0 0h80v56H0z" />
            <path d="m0 0 40 31L80 0" fill="none" />
          </svg>
        </span>
        <i
          aria-hidden
          className="absolute top-[6.25rem] h-2 w-44 rounded-full bg-ink transition-transform duration-500 ease-post group-hover:scale-x-110 group-data-over:scale-x-125 motion-reduce:transition-none"
        />
        <span className="font-display text-[1.625rem] leading-tight font-medium tracking-[-0.025em]">
          {own.reading ? "Reading your file" : "Drop a CSV here, or choose one"}
        </span>
        <span className="mt-2 max-w-[44ch] leading-normal text-pretty text-ink-2">
          One row per person, with a column that says yes or no. It stays in this browser. Nothing is uploaded or saved.
        </span>
      </label>
      <div className="flex flex-col items-start justify-between gap-6 rounded-[1.75rem] bg-ink/5 p-6 sm:p-7">
        <div>
          <p className="font-display text-[1.625rem] leading-tight font-medium tracking-[-0.025em]">No file to hand?</p>
          <p className="mt-2 max-w-[40ch] leading-normal text-pretty text-ink-2">
            Try a made-up mailing from a gym to its past members. One column in it is a trap. See if the reviewer notices.
          </p>
        </div>
        <Button variant="outline" onClick={own.loadSample} disabled={own.reading}>
          Use the sample file
        </Button>
      </div>
      <p role="status" className="sr-only">
        {own.reading ? "Reading your file" : ""}
      </p>
      {own.problem && (
        <p role="alert" className="text-lg leading-snug text-pretty text-red lg:col-span-2">
          {own.problem}
        </p>
      )}
    </div>
  );
}

/** A choice written into the sentence. */
function Pick({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: ReactNode }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="mx-0.5 inline-block min-h-11 max-w-full cursor-pointer appearance-none rounded-xl bg-raised bg-[length:0.7rem] bg-[right_0.8rem_center] bg-no-repeat pr-8 pl-3.5 align-middle font-medium text-ellipsis transition-colors duration-150 [field-sizing:content] hover:bg-ink/8"
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8' fill='none' stroke='%23808a94' stroke-width='2'%3E%3Cpath d='m1 1.500 5 5 5-5'/%3E%3C/svg%3E\")",
      }}
    >
      {children}
    </select>
  );
}

function Setup({ columns, spec }: { columns: ColumnProfile[]; spec: OwnSpec }) {
  const { own } = useRun();
  const title = useRef<HTMLHeadingElement>(null);
  const outcome = columns.find((c) => c.name === spec.outcome);
  const [codes, setCodes] = useState(spec.missing.join(", "));

  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  // The fix button can add a code, so the box follows the settings.
  const typed = codes.split(/[\s,;]+/).filter(Boolean).map(Number);
  if (typed.filter((n) => !Number.isNaN(n)).join() !== spec.missing.join()) setCodes(spec.missing.join(", "));

  const outcomes = columns.filter((c) => c.values.length > 1 || (c.distinct > 0 && c.blanks > 0));
  const canBeFilled = (c: ColumnProfile) => c.blanks > 0;
  const chooseOutcome = (name: string) => {
    const next = columns.find((c) => c.name === name)!;
    const yes = next.values.find((v) => ["1", "yes", "y", "true", "t"].includes(v.toLowerCase())) ?? next.values.at(-1);
    own.change({ outcome: name, yes: next.values.length > 1 && yes !== undefined ? yes : null, date: spec.date === name ? null : spec.date });
  };
  const free = columns.filter((c) => c.name !== spec.outcome && c.name !== spec.date);
  const traits = free.filter((c) => c.note === null);
  const unused = free.filter((c) => c.note !== null);
  const toggle = (name: string) =>
    own.change({ banned: spec.banned.includes(name) ? spec.banned.filter((b) => b !== name) : [...spec.banned, name] });

  return (
    <div>
      <div className="arrive flex flex-wrap items-center gap-x-6 gap-y-2">
        <h2 ref={title} tabIndex={-1} className="text-xl tracking-[-0.015em] outline-none [overflow-wrap:anywhere]">
          {own.fileName}
        </h2>
        <p className="text-ink-2">
          {whole(own.profile!.rows)} rows, {columns.length} columns
        </p>
        <button type="button" onClick={own.clear} className="min-h-11 cursor-pointer underline decoration-ink/40 underline-offset-4 hover:decoration-ink">
          Use a different file
        </button>
      </div>

      <div
        style={{ "--delay": "80ms" } as CSSProperties}
        className="arrive mt-3 max-w-[62rem] font-display text-[clamp(1.25rem,2.1vw,1.625rem)] leading-[2.1] tracking-[-0.015em]"
      >
        Find the people{" "}
        <Pick label="Which way to look" value={spec.direction} onChange={(v) => own.change({ direction: v as OwnSpec["direction"] })}>
          <option value="low">least likely</option>
          <option value="high">most likely</option>
        </Pick>{" "}
        to have{" "}
        <Pick label="Outcome column" value={spec.outcome} onChange={chooseOutcome}>
          {outcomes.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </Pick>{" "}
        as{" "}
        <Pick label="Value that counts as yes" value={spec.yes ?? FILLED} onChange={(v) => own.change({ yes: v === FILLED ? null : v })}>
          {outcome?.values.map((v) => <option key={v}>{v}</option>)}
          {outcome && canBeFilled(outcome) && <option value={FILLED}>anything but blank</option>}
        </Pick>
        . Check each rule across{" "}
        <Pick label="Date column" value={spec.date ?? ""} onChange={(v) => own.change({ date: v || null })}>
          <option value="">no dates</option>
          {columns
            .filter((c) => c.name !== spec.outcome && (c.kind === "date" || (c.kind !== "unusable" && c.values.length > 1 && c.values.length <= 6) || c.kind === "number"))
            .sort((a, b) => Number(b.kind === "date") - Number(a.kind === "date"))
            .map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
        </Pick>
        . Treat{" "}
        <input
          aria-label="Numbers that mean missing, separated by commas"
          value={codes}
          placeholder="no codes"
          size={Math.max(8, codes.length)}
          onChange={(e) => {
            setCodes(e.target.value);
            const numbers = e.target.value.split(/[\s,;]+/).filter(Boolean).map(Number).filter((n) => !Number.isNaN(n));
            own.change({ missing: numbers });
          }}
          className="mx-0.5 min-h-11 max-w-full rounded-xl bg-raised px-3.5 align-middle font-medium placeholder:text-ink-2"
        />{" "}
        as missing, and ignore groups under{" "}
        <Pick label="Smallest group" value={String(spec.minPercent)} onChange={(v) => own.change({ minPercent: Number(v) })}>
          {[0.5, 1, 2, 5, 10].map((p) => (
            <option key={p} value={p}>
              {p}%
            </option>
          ))}
        </Pick>{" "}
        of everyone.
      </div>

      <fieldset className="mt-5">
        <legend className="leading-normal text-pretty text-ink-2">
          It may use these columns. Press one to ban it, above all if it is only known after the outcome.
        </legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {traits.map((c, i) => {
            const banned = spec.banned.includes(c.name);
            return (
              <button
                key={c.name}
                type="button"
                aria-pressed={banned}
                aria-label={`Ban ${c.name}`}
                onClick={() => toggle(c.name)}
                style={{ "--delay": `${160 + Math.min(i, 14) * 45}ms` } as CSSProperties}
                className={cn(
                  "arrive min-h-11 max-w-full cursor-pointer rounded-xl px-4 py-2 text-left transition-colors duration-200",
                  banned ? "bg-ink/5 text-ink-2" : "bg-raised hover:bg-ink/8",
                )}
              >
                <span className="relative [overflow-wrap:anywhere]">
                  {c.name}
                  <i
                    className={cn(
                      "absolute inset-x-[-3px] top-1/2 h-0.5 origin-left bg-red transition-transform duration-300 ease-post motion-reduce:transition-none",
                      !banned && "scale-x-0",
                    )}
                  />
                </span>
              </button>
            );
          })}
        </div>
        {unused.length > 0 && (
          <p className="mt-3 max-w-[80ch] text-sm leading-normal text-ink-2 [overflow-wrap:anywhere]">
            Left out: {unused.map((c) => `${c.name} (${c.note!.charAt(0).toLowerCase()}${c.note!.slice(1)})`).join(", ")}.
          </p>
        )}
      </fieldset>

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Button onClick={() => {
            own.run();
            const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
            document.getElementById("floor")!.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
          }}>Run the pipeline</Button>
        <p role="status" className="text-ink-2">
          {own.changed && !own.running ? "The settings have changed since the result below." : ""}
        </p>
      </div>
    </div>
  );
}

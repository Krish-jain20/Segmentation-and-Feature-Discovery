"use client";

import type { ReactNode } from "react";
import { TESTS } from "@engine";
import { useRun } from "@/components/run-provider";
import { percent, ruleName, times, whole } from "@/lib/result";
import { from, growX, rise } from "@/lib/fx";
import { useStage } from "@/lib/use-stage";
import { cn } from "@/lib/utils";

/** Plays its children each time it comes into view. */
function Figure({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div
      {...useStage<HTMLDivElement>()}
      role="img"
      aria-label={label}
      className={cn("scene flex min-h-60 flex-col justify-center overflow-clip rounded-3xl bg-raised p-6 sm:p-8", className)}
    >
      {children}
    </div>
  );
}

export function BriefFigure() {
  const { mode, own } = useRun();
  const spec = mode === "own" ? own.view?.spec : undefined;
  const banned = spec ? spec.banned.join(", ") : "APPLICATION_STATUS";
  const rows = spec
    ? [
        ["Outcome", spec.outcome],
        ["Direction", spec.direction === "low" ? "least likely" : "most likely"],
        ["Periods", spec.date ?? "none"],
      ]
    : [
        ["Outcome", "APPLICATION_ID"],
        ["Direction", "suppression"],
        ["Waves", "MAIL_DATE"],
      ];
  return (
    <Figure
      label={spec ? "The settings from your last run." : "A run spec. The leaked column is struck out and banned."}
      className="font-mono text-[0.9375rem]"
    >
      {rows.map(([key, value], i) => (
        <p key={key} style={rise(i)} className="fx flex justify-between gap-4 border-b border-rule py-2.5">
          <span className="font-sans text-ink-2">{key}</span>
          <span className="truncate">{value}</span>
        </p>
      ))}
      <p style={rise(3)} className="fx flex justify-between gap-4 py-2.5">
        <span className="font-sans text-ink-2">Banned</span>
        <span className="relative truncate">
          {banned || "none"}
          {banned && <i style={growX(7)} className="fx absolute inset-x-0 top-1/2 h-0.5 origin-left bg-red" />}
        </span>
      </p>
    </Figure>
  );
}

export function CutFigure() {
  return (
    <Figure label="One population, cut into five bands. One band drops away from the rest.">
      <div className="flex h-24 gap-0">
        {[-14, -5, 0, 6, 14].map((x, i) => (
          <i
            key={x}
            className={cn("fx h-full flex-1 first:rounded-l-xl last:rounded-r-xl", i === 2 ? "bg-blue" : "bg-ink/15")}
            style={{ ...from("none", 250 + i * 40), transform: `translate(${x}px, ${i === 2 ? 26 : 0}px)` }}
          />
        ))}
      </div>
      <p style={rise(5)} className="fx mt-12 text-ink-2">
        One trait, five equal bands. One replies less than the rest.
      </p>
    </Figure>
  );
}

export function CombineFigure() {
  const { latest } = useRun();
  const top = latest.segments[0];
  if (!top) return <Figure label="No rule survived the last run.">No rule survived your last run.</Figure>;
  const { parts } = top;
  return (
    <Figure label={`Top rule from your last run: ${ruleName(top)}. ${whole(top.size)} people, ${times(top.lift)} the base rate.`}>
      <div className="flex flex-col items-start gap-1.5">
        {parts.map((part, i) => (
          <span
            key={part}
            className="fx rounded-xl bg-blue px-4 py-2.5 text-lg text-page [overflow-wrap:anywhere]"
            style={from(i % 2 ? "translate(90px, 16px) rotate(5deg)" : "translate(-40px, 0) rotate(-4deg)", 100 + i * 90, 0)}
          >
            {part}
          </span>
        ))}
      </div>
      <p style={rise(4)} className="fx mt-6 text-ink-2">
        The top rule from your last run: {whole(top.size)} people, replying at {times(top.lift)} the base rate.
      </p>
    </Figure>
  );
}

export function MailingsFigure() {
  const { latest } = useRun();
  const top = latest.segments[0];
  const rates = top?.waveRates ?? [];
  const { waves, waveBase, baseRate, source } = latest;
  const max = Math.max(baseRate, ...waveBase, ...rates) * 1.2;
  if (!rates.length)
    return (
      <Figure label="Nothing to compare across periods in the last run.">
        {top ? "Your last run had no date column, so nothing could be compared across periods." : "No rule survived your last run."}
      </Figure>
    );
  const columns = { gridTemplateColumns: `repeat(${rates.length}, minmax(0, 1fr))` };
  return (
    <Figure
      label={`Top rule by mailing: ${rates.map((r, i) => `${waves[i]} ${percent(r)}`).join(", ")}. Base rate ${percent(baseRate)}.`}
    >
      <div style={columns} className={cn("relative grid h-40 border-b border-ink/20", rates.length > 3 ? "gap-2 sm:gap-4" : "gap-5 sm:gap-9")}>
        {rates.map((rate, i) => (
          <div key={waves[i]} className="relative">
            <i
              className="fx absolute inset-x-0 bottom-0 origin-bottom rounded-t-lg bg-blue"
              style={{ ...from("scaleY(0)", 100 + i * 110), height: `${(100 * rate) / max}%` }}
            />
            {source === "own" && (
              <i className="fx absolute inset-x-0 h-0.5 origin-left bg-ink" style={{ ...growX(4 + i), bottom: `${(100 * waveBase[i]) / max}%` }} />
            )}
          </div>
        ))}
        {source === "example" && (
          <>
            <i className="fx absolute inset-x-0 h-0.5 origin-left bg-ink" style={{ ...growX(4), bottom: `${(100 * baseRate) / max}%` }} />
            <span className="absolute left-0 pb-1.5 text-sm" style={{ bottom: `${(100 * baseRate) / max}%` }}>
              Base rate <span className="font-mono">{percent(baseRate)}</span>
            </span>
          </>
        )}
      </div>
      <div style={columns} className={cn("mt-2 grid text-sm leading-snug text-ink-2", rates.length > 3 ? "gap-2 sm:gap-4" : "gap-5 sm:gap-9")}>
        {rates.map((rate, i) => (
          <span key={waves[i]}>
            {waves[i]}
            <span className="block font-mono text-ink">{percent(rate)}</span>
          </span>
        ))}
      </div>
      {source === "own" && <p className="mt-4 text-sm text-ink-2">The black line is the base rate in each period.</p>}
    </Figure>
  );
}

export function DriversFigure() {
  const { latest } = useRun();
  const drivers = latest.drivers.slice(0, 5);
  return (
    <Figure label={`Strongest traits in your last run, in order: ${drivers.map((d) => d.name).join(", ")}.`}>
      <div className="space-y-3">
        {drivers.map((d, i) => (
          <div key={d.name}>
            <span className="text-[0.9375rem] [overflow-wrap:anywhere]">{d.name}</span>
            <i
              className="fx mt-1 block h-2.5 origin-left rounded-r-[4px] bg-blue"
              style={{ ...growX(i), width: `${(100 * d.strength) / drivers[0].strength}%` }}
            />
          </div>
        ))}
      </div>
    </Figure>
  );
}

export function ReviewFigure() {
  const { latest } = useRun();
  const shown = latest.checks.slice(0, 6);
  return (
    <Figure label={`The reviewer reads the files. ${whole(latest.picked)} people are in the top two groups.`}>
      <ul className="space-y-2.5">
        {shown.map((c, i) => (
          <li key={c.id} style={rise(i)} className="fx flex items-center gap-3 text-lg">
            <svg
              viewBox="0 0 20 20"
              className={cn("size-5 shrink-0", c.status === "fail" && "text-red", c.status === "skipped" && "text-ink-2")}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <path className="fx-draw" pathLength={1} d={c.status === "pass" ? "m3 10.5 4.5 4.5L17 5" : c.status === "fail" ? "M4 4l12 12M16 4 4 16" : "M4 10h12"} />
            </svg>
            {TESTS.find((t) => t.id === c.id)!.name}
          </li>
        ))}
      </ul>
    </Figure>
  );
}

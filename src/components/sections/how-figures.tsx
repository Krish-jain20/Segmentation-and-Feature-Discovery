"use client";

import type { ReactNode } from "react";
import { TESTS } from "@engine";
import { useRun } from "@/components/run-provider";
import { peopleToSkip, percent, times, whole } from "@/lib/result";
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
  return (
    <Figure label="A run spec. The leaked column is struck out and banned." className="font-mono text-[0.9375rem]">
      {[
        ["Outcome", "APPLICATION_ID"],
        ["Direction", "suppression"],
        ["Waves", "MAIL_DATE"],
      ].map(([key, value], i) => (
        <p key={key} style={rise(i)} className="fx flex justify-between gap-4 border-b border-rule py-2.5">
          <span className="font-sans text-ink-2">{key}</span>
          <span className="truncate">{value}</span>
        </p>
      ))}
      <p style={rise(3)} className="fx flex justify-between gap-4 py-2.5">
        <span className="font-sans text-ink-2">Banned</span>
        <span className="relative truncate">
          APPLICATION_STATUS
          <i style={growX(7)} className="fx absolute inset-x-0 top-1/2 h-0.5 origin-left bg-red" />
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
  const { result } = useRun();
  const top = result.segments[0];
  if (!top) return <Figure label="No rule survived the last run.">No rule survived your last run.</Figure>;
  const parts = top.name.split(", ");
  return (
    <Figure label={`Top rule from your last run: ${top.name}. ${whole(top.size)} people, ${times(top.lift)} the base rate.`}>
      <div className="flex flex-col items-start gap-1.5">
        {parts.map((part, i) => (
          <span
            key={part}
            className="fx rounded-xl bg-blue px-4 py-2.5 text-lg text-page"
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
  const { result } = useRun();
  const top = result.segments[0];
  const rates = top?.waveRates ?? [];
  const max = Math.max(result.baseRate, ...rates) * 1.2;
  return (
    <Figure
      label={`Top rule by mailing: ${rates.map((r, i) => `${result.waves[i]} ${percent(r)}`).join(", ")}. Base rate ${percent(result.baseRate)}.`}
    >
      <div className="relative grid h-40 grid-cols-3 gap-5 border-b border-ink/20 sm:gap-9">
        {rates.map((rate, i) => (
          <div key={result.waves[i]} className="relative">
            <i
              className="fx absolute inset-x-0 bottom-0 origin-bottom rounded-t-lg bg-blue"
              style={{ ...from("scaleY(0)", 100 + i * 110), height: `${(100 * rate) / max}%` }}
            />
          </div>
        ))}
        <i
          className="fx absolute inset-x-0 h-0.5 origin-left bg-ink"
          style={{ ...growX(4), bottom: `${(100 * result.baseRate) / max}%` }}
        />
        <span className="absolute left-0 pb-1.5 text-sm" style={{ bottom: `${(100 * result.baseRate) / max}%` }}>
          Base rate <span className="font-mono">{percent(result.baseRate)}</span>
        </span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-5 text-sm text-ink-2 sm:gap-9">
        {rates.map((rate, i) => (
          <span key={result.waves[i]}>
            {result.waves[i]}
            <span className="block font-mono text-ink">{percent(rate)}</span>
          </span>
        ))}
      </div>
    </Figure>
  );
}

export function DriversFigure() {
  const { result } = useRun();
  const drivers = result.drivers.slice(0, 5);
  return (
    <Figure label={`Strongest traits in your last run, in order: ${drivers.map((d) => d.name).join(", ")}.`}>
      <div className="space-y-3">
        {drivers.map((d, i) => (
          <div key={d.name}>
            <span className="text-[0.9375rem]">{d.name}</span>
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
  const { result } = useRun();
  const shown = result.checks.slice(0, 6);
  return (
    <Figure label={`The reviewer reads the files. ${whole(peopleToSkip(result))} people are up for skipping.`}>
      <ul className="space-y-2.5">
        {shown.map((c, i) => (
          <li key={c.id} style={rise(i)} className="fx flex items-center gap-3 text-lg">
            <svg
              viewBox="0 0 20 20"
              className={cn("size-5 shrink-0", !c.passed && "text-red")}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <path className="fx-draw" pathLength={1} d={c.passed ? "m3 10.5 4.5 4.5L17 5" : "M4 4l12 12M16 4 4 16"} />
            </svg>
            {TESTS.find((t) => t.id === c.id)!.name}
          </li>
        ))}
      </ul>
    </Figure>
  );
}

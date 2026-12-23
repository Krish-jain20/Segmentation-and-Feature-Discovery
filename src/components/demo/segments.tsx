"use client";

import type { CSSProperties } from "react";
import { useRun } from "@/components/run-provider";
import { percent, ruleName, times, whole } from "@/lib/result";
import { cn } from "@/lib/utils";

export function Segments() {
  const { mode, view, running, log } = useRun();
  const { segments, baseRate, waves, waveBase, direction } = view!;
  // In a real file the base rate drifts, so each period is placed by its distance from its own.
  const placed = (rate: number, wave: number) => (waveBase[wave] ? (rate / waveBase[wave]) * baseRate : baseRate);
  const max = Math.max(baseRate * 1.25, ...segments.flatMap((s) => [s.rate, ...s.waveRates.map(placed)])) * 1.06;
  const title =
    mode === "example"
      ? `${segments.length} groups that rarely write back`
      : segments.length === 0
        ? "No group worth acting on"
        : `${segments.length} ${segments.length === 1 ? "group" : "groups"} ${direction === "low" ? "least" : "most"} likely to say yes`;
  const at = (rate: number) => `${((100 * rate) / max).toFixed(2)}%`;

  const slide = (rate: number) => ({ transform: `translateX(${at(rate)})` });

  return (
    <section aria-labelledby="segments-title" className={cn("transition-opacity duration-300", running && "opacity-40")}>
      <h2 id="segments-title" className="text-[1.875rem] leading-tight tracking-[-0.025em]">
        {title}
      </h2>
      {segments.length === 0 && (
        <p className="mt-3 max-w-[52ch] text-lg leading-[1.55] text-pretty text-ink-2">
          The search always finds something, so a group is only shown when it beats shuffled data. Nothing did this time.
        </p>
      )}
      {segments.length > 0 && (
      <>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-2">
        <span className="flex items-center gap-2">
          <i className="size-3.5 rounded-full bg-blue" /> {mode === "example" ? "Across all three mailings" : "The whole file"}
        </span>
        {waves.length > 0 && (
          <span className="flex items-center gap-2">
            <i className="size-2.5 rounded-full border-[1.5px] border-blue" />{" "}
            {mode === "example" ? "Each mailing on its own" : "Each period, against its own base rate"}
          </span>
        )}
      </div>
      <div className="mt-3 sm:pr-[15.5rem]">
        <div className="relative h-6 text-sm">
          <span className="absolute inset-0" style={slide(baseRate)}>
            <span className="absolute bottom-0 -translate-x-1/2 whitespace-nowrap">
              Base rate <span className="font-mono">{percent(baseRate)}</span>
            </span>
          </span>
        </div>
      </div>
      <ul className="mt-1">
          {segments.map((s, row) => (
            <li
              key={`${mode} ${log[0].n} ${ruleName(s)}`}
              style={{ "--delay": `${row * 60}ms`, "--base": at(baseRate) } as CSSProperties}
              className="arrive grid items-center gap-x-6 border-t border-rule pt-3 pb-2 sm:grid-cols-[minmax(0,1fr)_14rem]"
            >
              <span className="[overflow-wrap:anywhere] sm:col-span-2">{ruleName(s)}</span>
              <span className="grid grid-cols-[8.5em_4em_4em] font-mono text-sm text-ink-2 sm:order-last sm:grid-cols-[1fr_4em_4em] sm:text-right">
                <span>{whole(s.size)} people</span>
                <span>{percent(s.rate)}</span>
                <span>{times(s.lift)}</span>
              </span>
              <div
                role="img"
                aria-label={waves.map((w, i) => `${w} ${percent(s.waveRates[i])}`).join(", ") || `Overall ${percent(s.rate)}`}
                className="relative h-8"
              >
                <i className="absolute inset-x-0 top-1/2 h-px bg-ink/15" />
                <i className="absolute inset-0" style={slide(baseRate)}>
                  <i className="absolute inset-y-0.5 -left-px w-0.5 bg-ink" />
                </i>
                {/* Each dot starts on the base rate and falls to where the group really sits. */}
                <i className="fall pointer-events-none absolute inset-0" style={slide(s.rate)}>
                  <i
                    title={`Overall ${percent(s.rate)}`}
                    className="pointer-events-auto absolute top-1/2 left-0 size-4 -translate-1/2 rounded-full bg-blue"
                  />
                </i>
                {s.waveRates.map((rate, i) => (
                  <i key={waves[i]} className="fall pointer-events-none absolute inset-0" style={slide(placed(rate, i))}>
                    <i
                      title={`${waves[i]} ${percent(rate)}`}
                      className="pointer-events-auto absolute top-1/2 left-0 size-2.5 -translate-1/2 rounded-full border-[1.5px] border-blue bg-page"
                    />
                  </i>
                ))}
              </div>
            </li>
          ))}
      </ul>
      </>
      )}
    </section>
  );
}

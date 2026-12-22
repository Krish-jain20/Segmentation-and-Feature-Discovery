"use client";

import type { CSSProperties } from "react";
import { useRun } from "@/components/run-provider";
import { percent, times, whole } from "@/lib/result";
import { cn } from "@/lib/utils";

export function Segments() {
  const { result, running, log } = useRun();
  const { segments, baseRate, waves } = result;
  const max = Math.max(baseRate * 1.25, ...segments.flatMap((s) => s.waveRates)) * 1.06;
  const at = (rate: number) => `${((100 * rate) / max).toFixed(2)}%`;

  const slide = (rate: number) => ({ transform: `translateX(${at(rate)})` });

  return (
    <section aria-labelledby="segments-title" className={cn("transition-opacity duration-300", running && "opacity-40")}>
      <h2 id="segments-title" className="text-[1.875rem] leading-tight tracking-[-0.025em]">
        {segments.length} groups that rarely write back
      </h2>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-2">
        <span className="flex items-center gap-2">
          <i className="size-3.5 rounded-full bg-blue" /> Across all three mailings
        </span>
        <span className="flex items-center gap-2">
          <i className="size-2.5 rounded-full border-[1.5px] border-blue" /> Each mailing on its own
        </span>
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
              key={`${log[0].n} ${s.name}`}
              style={{ "--delay": `${row * 60}ms`, "--base": at(baseRate) } as CSSProperties}
              className="arrive grid items-center gap-x-6 border-t border-rule pt-3 pb-2 sm:grid-cols-[minmax(0,1fr)_14rem]"
            >
              <span className="sm:col-span-2">{s.name}</span>
              <span className="grid grid-cols-[8.5em_4em_4em] font-mono text-sm text-ink-2 sm:order-last sm:grid-cols-[1fr_4em_4em] sm:text-right">
                <span>{whole(s.size)} people</span>
                <span>{percent(s.rate)}</span>
                <span>{times(s.lift)}</span>
              </span>
              <div
                role="img"
                aria-label={waves.map((w, i) => `${w} ${percent(s.waveRates[i])}`).join(", ")}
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
                  <i key={waves[i]} className="fall pointer-events-none absolute inset-0" style={slide(rate)}>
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
    </section>
  );
}

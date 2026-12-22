"use client";

import type { ReactNode } from "react";
import { from } from "@/lib/fx";
import { useStage } from "@/lib/use-stage";
import { cn } from "@/lib/utils";
import { Heading } from "./heading";

const PAIRS = [
  {
    maker: ["segment-discovery", "Writes the run spec, runs the four analysis stages and explains the ranked rules."],
    checker: ["segment-discovery-reviewer", "Audits the files across 12 areas and gives a verdict."],
  },
  {
    maker: ["dataset-analyzer", "Runs a 20-item data review in five phases, then writes a report and slides."],
    checker: ["eda-reviewer", "Audits that report for gaps, contradictions and vague advice."],
  },
];

const PHASES: [string, string[]][] = [
  ["Understand", ["Objective", "Shape", "Data dictionary"]],
  [
    "Quality",
    ["Duplicates", "Missing values", "Mixed types", "Inconsistent labels", "Impossible values", "Redundant columns"],
  ],
  ["Single columns", ["Number summaries", "Category summaries", "Distribution shape", "Outliers"]],
  ["Relationships", ["Correlation", "The outcome", "Pairs of columns", "Possible new features"]],
  ["Special cases", ["Trends over time", "Time-series tests", "Text"]],
];

const HABITS = [
  ["It remembers", "A memory file holds past base rates, rules, drivers and settings. The skill reads it before each run."],
  ["It keeps a diary", "Every run, and every change to the tools, goes into a changelog."],
  ["It never overwrites", "Old outputs are copied first. The 30 most recent run dates are kept."],
  ["It asks", "A person accepts or rejects every segment."],
];

export function Project() {
  return (
    <section id="project" className="shell py-24 lg:py-32">
      <Heading className="max-w-[16ch]">Five skills, in pairs that check each other</Heading>
      <p className="mt-7 max-w-[62ch] text-lg leading-[1.6] text-pretty text-ink-2">
        One does the work and hands it over. The other never re-runs the numbers. It compares the files with each other
        and points to evidence for everything it finds.
      </p>

      <div className="mt-14 space-y-5">
        {PAIRS.map(({ maker, checker }, i) => (
          <Scene
            key={maker[0]}
            className="grid items-stretch lg:grid-cols-[minmax(0,1fr)_9rem_minmax(0,1fr)]"
          >
            <Skill name={maker[0]} text={maker[1]} role="Does the work" />
            <div aria-hidden className="relative h-20 lg:h-auto">
              <i className="absolute max-lg:inset-y-0 max-lg:left-10 max-lg:w-0.5 lg:inset-x-0 lg:top-1/2 lg:h-0.5 bg-ink/15" />
              <svg
                viewBox="-1 -1 36 26"
                className="fx absolute w-11 max-lg:top-1/2 max-lg:left-[1.2rem] max-lg:-mt-4 lg:top-1/2 lg:left-1/2 lg:-mt-4 lg:-ml-5.5"
                fill="none"
                stroke="var(--ink)"
                strokeWidth="1.8"
                strokeLinejoin="round"
                style={from("translateX(-48px) rotate(-10deg)", 250 + i * 100)}
              >
                <path d="M0 0h34v24H0z" fill="var(--page)" />
                <path d="m0 0 17 13L34 0" />
              </svg>
            </div>
            <Skill name={checker[0]} text={checker[1]} role="Checks it" dark />
          </Scene>
        ))}
        <p className="max-w-[62ch] pt-3 text-lg leading-[1.6] text-pretty text-ink-2">
          The fifth, <span className="font-mono text-base text-ink">business-writing-and-advisory</span>, turns rough
          analysis into plain business language.
        </p>
      </div>

      <div className="mt-24">
        <h3 className="max-w-[24ch] text-[clamp(1.625rem,2.6vw,2.25rem)] leading-[1.08] tracking-[-0.03em]">
          Before any search, twenty questions about the data
        </h3>
        <div className="mt-8 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-5">
          {PHASES.map(([phase, items], p) => (
            <Scene key={phase}>
              <p className="border-b-2 border-ink pb-2 font-medium">{phase}</p>
              <ul className="mt-3 space-y-2">
                {items.map((item, i) => (
                  <li key={item} className="flex items-center gap-2.5 text-ink-2">
                    <svg viewBox="0 0 16 16" aria-hidden className="size-4 shrink-0 text-ink" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path
                        className="fx-draw"
                        pathLength={1}
                        style={from("none", p * 120 + i * 70)}
                        d="m2.500 8.500 3.500 3.500 7.500-8"
                      />
                    </svg>
                    {item}
                  </li>
                ))}
              </ul>
            </Scene>
          ))}
        </div>
        <p className="mt-7 max-w-[62ch] text-ink-2">Special cases are skipped, with a stated reason, when they don’t apply.</p>
      </div>

      <dl className="mt-24 grid gap-x-14 gap-y-8 lg:grid-cols-2">
        {HABITS.map(([name, text]) => (
          <div key={name} className="rise border-t border-ink/20 pt-5">
            <dt className="font-display text-[1.625rem] font-medium tracking-[-0.025em]">{name}</dt>
            <dd className="mt-1.5 max-w-[46ch] text-lg leading-[1.5] text-pretty text-ink-2">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Scene({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div {...useStage<HTMLDivElement>()} className={cn("scene", className)}>
      {children}
    </div>
  );
}

function Skill({ name, text, role, dark }: { name: string; text: string; role: string; dark?: boolean }) {
  return (
    <div
      style={from(`translateX(${dark ? 36 : -36}px)`, dark ? 150 : 0)}
      className={cn("fx rounded-3xl p-6 sm:p-8", dark ? "bg-ink text-page" : "bg-raised")}
    >
      <p className={dark ? "opacity-80" : "text-ink-2"}>{role}</p>
      <h3 className="mt-6 font-mono text-[clamp(1.0625rem,1.7vw,1.375rem)] font-medium tracking-[-0.02em] [overflow-wrap:anywhere]">
        {name}
      </h3>
      <p className="mt-2 max-w-[42ch] text-lg leading-[1.5] text-pretty">{text}</p>
    </div>
  );
}

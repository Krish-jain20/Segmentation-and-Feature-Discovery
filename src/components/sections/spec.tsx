"use client";

import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { useState } from "react";
import { useRun } from "@/components/run-provider";
import type { OwnSpec } from "@/lib/own/types";
import { cn } from "@/lib/utils";
import { Heading } from "./heading";

const EXAMPLE = [
  {
    code: `"target": { "from_notnull": "APPLICATION_ID" }`,
    says: "What counts as a reply. Here, anyone who has an application ID.",
  },
  { code: `"direction": "suppression"`, says: "Which way to look. Suppression hunts for the people least likely to reply." },
  {
    code: `"exclude_columns": ["APPLICATION_STATUS"]`,
    says: "Columns to ban. This one is only filled in after someone replies, so using it is cheating.",
  },
  { code: `"time_column": "MAIL_DATE"`, says: "How to tell one mailing from the next, so every rule can be checked in each." },
  { code: `"missing_sentinels": [997, 998, 999]`, says: "Numbers that really mean “unknown”. They are treated as missing." },
  { code: `"min_segment_pct": 1.0`, says: "The smallest group worth reporting, as a share of everyone." },
];

/** The settings the visitor chose for their own file, written the same way. */
function linesFor(spec: OwnSpec) {
  const q = (value: string) => JSON.stringify(value);
  return [
    {
      code: `"target": { ${spec.yes === null ? `"from_notnull": ${q(spec.outcome)}` : `${q(spec.outcome)}: ${q(spec.yes)}`} }`,
      says: spec.yes === null ? `What counts as a yes. Here, anyone with something in “${spec.outcome}”.` : `What counts as a yes. Here, “${spec.outcome}” has to be “${spec.yes}”.`,
    },
    {
      code: `"direction": "${spec.direction === "low" ? "least likely" : "most likely"}"`,
      says: `Which way to look. You asked for the people ${spec.direction === "low" ? "least" : "most"} likely to be a yes.`,
    },
    {
      code: `"exclude_columns": [${spec.banned.map(q).join(", ")}]`,
      says: spec.banned.length ? "Columns you banned, so no rule can use them." : "Columns to ban. You haven’t banned any.",
    },
    {
      code: `"time_column": ${spec.date === null ? "null" : q(spec.date)}`,
      says: spec.date === null ? "How to tell one period from the next. Without a date column, rules can’t be rechecked over time." : "How to tell one period from the next, so every rule can be checked in each.",
    },
    {
      code: `"missing_sentinels": [${spec.missing.join(", ")}]`,
      says: spec.missing.length ? "Numbers that really mean “unknown” in your file. They are treated as missing." : "Numbers that really mean “unknown”. Your file has none.",
    },
    { code: `"min_segment_pct": ${spec.minPercent.toFixed(1)}`, says: "The smallest group worth reporting, as a share of everyone." },
  ];
}

export function Spec() {
  const [active, setActive] = useState(0);
  const { mode, own } = useRun();
  const LINES = mode === "own" && own.view ? linesFor(own.view.spec) : EXAMPLE;
  return (
    <section id="spec" className="shell grid items-center gap-x-16 gap-y-10 pb-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:pb-36">
      <div>
        <Heading className="max-w-[14ch]">A new dataset needs a new spec, not new code</Heading>
        <p className="mt-7 max-w-[52ch] text-lg leading-[1.6] text-pretty text-ink-2">
          Nothing about a particular company or file lives in the tools. The same pipeline can look for churn, fraud or
          best prospects by changing the outcome and the direction.
        </p>
      </div>
      <div className="rounded-[1.75rem] bg-stage p-3 text-white">
        <p className="px-4 pt-3 font-mono text-white/75" aria-hidden>
          {"{"}
        </p>
        <ul>
          {LINES.map((line, i) => (
            <li key={line.code}>
              <button
                type="button"
                aria-pressed={active === i}
                onClick={() => setActive(i)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
                onFocus={() => setActive(i)}
                className="relative block w-full cursor-pointer px-4 py-2.5 text-left font-mono text-[clamp(0.8125rem,1.15vw,0.9375rem)] [overflow-wrap:anywhere] focus-visible:outline-white"
              >
                <i
                  className={cn(
                    "absolute inset-0 origin-left rounded-xl bg-white/12 transition-[transform,opacity] duration-300 ease-post",
                    active !== i && "scale-x-[0.94] opacity-0",
                  )}
                />
                <span className={cn("relative block pl-5 transition-colors duration-200", active !== i && "text-white/75")}>
                  {line.code}
                  {i < LINES.length - 1 && ","}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="px-4 pb-3 font-mono text-white/75" aria-hidden>
          {"}"}
        </p>
        <div role="status" className="grid min-h-28 overflow-hidden rounded-2xl bg-raised p-5 text-lg leading-snug text-ink">
          <AnimatePresence initial={false}>
            <m.p
              key={`${mode} ${active}`}
              className="col-start-1 row-start-1 max-w-[46ch] text-pretty"
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -26 }}
              transition={{ duration: 0.3 }}
            >
              {LINES[active].says}
            </m.p>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

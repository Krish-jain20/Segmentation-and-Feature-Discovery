"use client";

import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { useMemo, useState } from "react";
import { useRun } from "@/components/run-provider";
import { answersFor } from "@/lib/answers";
import { cn } from "@/lib/utils";

/** Questions a visitor is likely to have, answered from the run on screen. */
export function Ask() {
  const { mode, view, verdict, signedOff, running, log } = useRun();
  const [active, setActive] = useState(0);
  const answers = useMemo(() => answersFor(view!, verdict!, signedOff), [view, verdict, signedOff]);
  const { answer } = answers[active];

  return (
    <section aria-labelledby="ask-title" className={cn("mt-16 transition-opacity duration-300", running && "opacity-40")}>
      <h2 id="ask-title" className="text-[1.875rem] leading-tight tracking-[-0.025em]">
        Ask about this result
      </h2>
      <div className="mt-5 grid gap-x-14 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.42fr)]">
        <div className="flex flex-wrap gap-2 lg:flex-col lg:items-start">
          {answers.map((a, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={active === i}
              onClick={() => setActive(i)}
              className={cn(
                "min-h-11 cursor-pointer rounded-2xl px-4 py-2 text-left transition-[background-color,color,transform] duration-300 ease-post motion-reduce:transition-none",
                active === i ? "bg-ink text-page lg:translate-x-3" : "bg-raised hover:bg-ink/8",
              )}
            >
              {a.question}
            </button>
          ))}
        </div>
        <div role="status" className="grid min-h-44 content-start overflow-hidden">
          <AnimatePresence initial={false}>
            <m.p
              key={`${mode} ${log[0].n} ${active} ${answer}`}
              className="col-start-1 row-start-1 max-w-[46ch] font-display text-[clamp(1.25rem,1.9vw,1.625rem)] leading-[1.4] tracking-[-0.015em] text-pretty [overflow-wrap:anywhere]"
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.35 }}
            >
              {answer}
            </m.p>
          </AnimatePresence>
        </div>
      </div>
      <p className="mt-3 text-sm text-ink-2">These answers are filled in from the numbers above. No AI model writes them.</p>
    </section>
  );
}

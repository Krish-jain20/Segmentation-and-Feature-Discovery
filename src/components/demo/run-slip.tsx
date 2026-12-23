"use client";

import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { STAGES } from "@engine";
import { useRun } from "@/components/run-provider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { download } from "@/lib/own/download";
import { STAGE_NAMES } from "@/lib/result";
import { cn } from "@/lib/utils";
import { Stamp } from "./stamp";

/** The counter slip: six stages fill in, then the verdict is stamped below the tear line. */
export function RunSlip() {
  const { mode, own, view, summaries, running, problem, verdict, line, signedOff, setSignedOff, fix, log } = useRun();
  const failed = !view?.segments.length || view.checks.some((c) => c.status === "fail");
  const names = mode === "own" ? { ...STAGE_NAMES, waves: "Recheck each period" } : STAGE_NAMES;
  const active = running ? STAGES.find((id) => !summaries[id]) : undefined;

  return (
    <section
      aria-label="Pipeline and verdict"
      aria-busy={running}
      className="flex flex-col rounded-2xl bg-raised lg:order-last lg:min-h-[38.5rem]"
    >
      <ol className="px-6 pt-4 pb-3">
        {STAGES.map((id) => {
          const summary = summaries[id];
          return (
            <li key={id} className="relative flex items-baseline justify-between gap-4 py-[0.4rem]">
              <span className={cn("whitespace-nowrap transition-colors duration-300", !summary && id !== active && "text-ink-2")}>
                {names[id]}
              </span>
              <span className="grid overflow-hidden text-right text-[0.9375rem] text-ink-2">
                <AnimatePresence initial={false}>
                  <m.span
                    key={summary ?? "wait"}
                    className="col-start-1 row-start-1 first-letter:uppercase"
                    initial={{ y: "100%", opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: "-100%", opacity: 0 }}
                  >
                    {summary ?? (id === active ? "Working" : "Waiting")}
                  </m.span>
                </AnimatePresence>
              </span>
              {id === active && (
                <m.i
                  aria-hidden
                  className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-ink"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                />
              )}
            </li>
          );
        })}
      </ol>
      {/* The tear line of a counter slip */}
      <div aria-hidden className="relative mx-3 h-0 border-t-2 border-dotted border-ink/25">
        <i className="absolute -top-[11px] -left-[22px] size-5 rounded-full bg-stage" />
        <i className="absolute -top-[11px] -right-[22px] size-5 rounded-full bg-stage" />
      </div>
      <div className="flex grow flex-col px-6 pt-8 pb-4">
        <div className="min-h-[5.25rem]">
          <AnimatePresence initial={false} mode="wait">
            {running || !verdict ? (
              <m.p
                key="reading"
                className="w-fit rounded-lg border-2 border-dashed border-ink/25 px-5 py-4 text-ink-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.12 }}
              >
                {active === "review" ? "The reviewer is reading" : "No verdict yet"}
              </m.p>
            ) : (
              <m.div
                key={`${mode} ${log[0].n} ${verdict}`}
                className="w-fit"
                initial={{ scale: 1.7, opacity: 0, rotate: -9 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.24, ease: [0.5, 0, 0.9, 0.6] }}
              >
                <Stamp verdict={verdict} failed={failed} />
              </m.div>
            )}
          </AnimatePresence>
        </div>
        <p className={cn("mt-4 text-lg leading-snug text-pretty transition-opacity duration-300", running && "opacity-0")}>
          {line}
        </p>
        {fix && !running && (
          <m.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <Button onClick={fix.apply} className="mt-4 h-auto w-full py-3 whitespace-normal [overflow-wrap:anywhere]">
              {fix.label}
            </Button>
          </m.div>
        )}
        {mode === "own" && own.view && !running && (
          <Button variant="outline" onClick={() => download(own.view!, own.fileName!, verdict!, line)} className="mt-2.5 w-full">
            Download the report
          </Button>
        )}
        {problem && <p role="alert" className="mt-3 text-red">{problem}</p>}
        <p role="status" className="sr-only">
          {running || !verdict ? "" : `Verdict: ${verdict}. ${line}`}
        </p>
        {view && (
        <div className="mt-auto pt-5">
          <label className="flex min-h-12 cursor-pointer items-center gap-3 border-t border-rule pt-3 leading-snug">
            <Checkbox checked={signedOff} onCheckedChange={(v) => setSignedOff(v === true)} />
            <span className="text-balance">A person has signed off the fair-lending review</span>
          </label>
        </div>
        )}
      </div>
    </section>
  );
}

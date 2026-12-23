"use client";

import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import type { CSSProperties } from "react";
import { FAULTS } from "@engine";
import { useRun } from "@/components/run-provider";
import { Button } from "@/components/ui/button";
import { Ask } from "./ask";
import { Checks } from "./checks";
import { FaultPicker } from "./fault-picker";
import { ModeSwitch } from "./mode-switch";
import { OwnPanel } from "./own-panel";
import { RunMemory } from "./run-memory";
import { RunSlip } from "./run-slip";
import { Segments } from "./segments";
import { SortingFloor } from "./sorting-floor";

const HEADLINE = ["It finds who won’t write back,", "then tries to prove itself wrong."];

export function Demo() {
  const { mode, setMode, view, fault, choose, rerun, newData } = useRun();
  let word = 0;

  return (
    <div className="shell pt-7 pb-24 lg:pt-9">
      <h1 className="text-[clamp(2.5rem,5.7vw,5rem)] leading-[0.98] tracking-[-0.045em]">
        {HEADLINE.map((line) => (
          <span key={line} className="lg:block">
            {line.split(" ").map((w) => (
              <span key={w}>
                <span className="word-drop" style={{ "--i": word++ } as CSSProperties}>
                  <span>{w}</span>
                </span>{" "}
              </span>
            ))}
          </span>
        ))}
      </h1>
      <p className="mt-5 max-w-[68ch] text-lg leading-[1.55] text-pretty text-ink-2">
        Segment Discovery is an AI analyst for direct mail. It picks out groups who rarely reply, so a company can stop
        writing to them. Then a separate reviewer goes looking for the flaw. Plant one and see if it gets caught.
      </p>

      <div id="demo" className="mt-8 scroll-mt-4">
        <ModeSwitch value={mode} onChange={setMode} />
        <div key={mode} className="mt-5">
          {mode === "own" ? <OwnPanel /> : (
            <>
        <FaultPicker value={fault} onChange={choose} />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-10 gap-y-4">
          <div className="grid min-h-[3lh] max-w-[58ch] flex-1 basis-80 leading-normal text-pretty text-ink-2 sm:min-h-[2lh]">
            <AnimatePresence initial={false}>
              <m.p
                key={fault}
                className="col-start-1 row-start-1"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.3 }}
              >
                {FAULTS.find((f) => f.id === fault)!.explain}
              </m.p>
            </AnimatePresence>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button onClick={rerun}>Run the pipeline</Button>
            <Button variant="outline" onClick={newData}>
              Use new random data
            </Button>
          </div>
        </div>
            </>
          )}
        </div>
      </div>

      <div id="floor" className="mt-7 scroll-my-3 grid gap-3 rounded-[1.75rem] bg-stage p-3 lg:grid-cols-[minmax(0,1fr)_24.5rem]">
        <RunSlip />
        <div className="p-4 sm:p-6">
          <SortingFloor />
        </div>
      </div>
      <p className="mt-3 text-sm text-ink-2">
        {mode === "example" ? "Made-up records. Runs in your browser." : "Your file stays in this browser and is gone when you close the page."} No
        AI model runs in this demo.
      </p>

      {view && (
        <>
          <Ask />
      <div className="mt-16 grid items-start gap-x-14 gap-y-14 lg:grid-cols-[minmax(0,1.42fr)_minmax(0,1fr)]">
        <Segments />
        <Checks />
      </div>
      <RunMemory />
        </>
      )}
    </div>
  );
}

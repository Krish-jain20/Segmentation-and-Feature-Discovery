"use client";

import { TESTS, type FaultId, type TestId } from "@engine";
import { useRun } from "@/components/run-provider";
import { FaultDrawing } from "@/components/demo/fault-picker";
import { PLANT } from "@/lib/result";
import { growX } from "@/lib/fx";
import { useStage } from "@/lib/use-stage";
import { cn } from "@/lib/utils";
import { Heading } from "./heading";

export function Tests() {
  const { result, signedOff, choose } = useRun();
  const passed = (id: TestId) => (id === "fair" ? signedOff : result.checks.find((c) => c.id === id)!.passed);
  const bars = useStage<HTMLDivElement>();
  const total = TESTS.filter((t) => passed(t.id)).length;

  const plant = (fault: FaultId) => {
    choose(fault);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("demo")!.scrollIntoView({ behavior: still ? "auto" : "smooth" });
    document.querySelector<HTMLInputElement>(`input[name="fault"][value="${fault}"]`)!.focus({ preventScroll: true });
  };

  return (
    <section id="tests" className="bg-stage py-24 text-white lg:py-32">
      <div className="shell">
        <Heading className="max-w-[17ch]">Twelve tests stand between a result and a decision</Heading>
        <p className="mt-7 max-w-[62ch] text-lg leading-[1.6] text-pretty text-white/75">
          Eleven are adapted from the reviewer skill. The chance test was added for this demo and is not in the original.
          Pick a test with an envelope to plant the mistake it looks for and watch it fail.
        </p>
        <p className="mt-10 font-display text-[1.625rem] font-medium tracking-[-0.025em]">
          Your last run passed {total} of {TESTS.length}
        </p>
        <div {...bars} aria-hidden className="scene mt-4 grid grid-cols-12 gap-1.5">
          {TESTS.map((t, i) => (
            <i key={t.id} className="relative h-2 overflow-hidden rounded-full bg-white/15">
              <i
                className={cn(
                  "fx absolute inset-0 origin-left rounded-full",
                  passed(t.id) ? "bg-white" : t.id === "fair" ? "hidden" : "bg-[#ff6b7a]",
                )}
                style={growX(i * 0.5)}
              />
            </i>
          ))}
        </div>

        <ul className="mt-12 grid gap-x-12 lg:grid-cols-2">
          {TESTS.map((t) => {
            const fault = PLANT[t.id];
            const body = (
              <>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-3">
                    <span className="font-display text-[1.375rem] leading-tight font-medium tracking-[-0.02em]">{t.name}</span>
                    <span className={cn("text-sm", passed(t.id) ? "text-white/75" : t.id === "fair" ? "font-medium" : "font-medium text-[#ff8b97]")}>
                      {passed(t.id) ? "Passed" : t.id === "fair" ? "Waiting for a person" : "Failed"}
                    </span>
                  </span>
                  <span className="mt-1.5 block leading-snug">{t.catches}</span>
                  <span className="mt-1 block text-[0.9375rem] leading-snug text-white/75">
                    {t.decides}
                    {t.id === "luck" && ". Added for this demo"}
                  </span>
                </span>
                {fault && (
                  <span className="flex w-24 shrink-0 flex-col items-end gap-1.5 text-right text-sm">
                    <FaultDrawing
                      id={fault}
                      className="h-9 w-11 transition-transform duration-300 ease-post group-hover:-translate-y-1 group-hover:-rotate-6"
                    />
                    <span className="underline decoration-white/40 underline-offset-4 group-hover:decoration-white">Plant it</span>
                  </span>
                )}
              </>
            );
            const shared = "flex w-full items-start gap-5 border-t border-white/15 py-5 text-left";
            return (
              <li key={t.id} className="rise">
                {fault ? (
                  <button
                    type="button"
                    onClick={() => plant(fault)}
                    className={cn(shared, "group cursor-pointer focus-visible:outline-white")}
                  >
                    {body}
                  </button>
                ) : (
                  <div className={shared}>{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

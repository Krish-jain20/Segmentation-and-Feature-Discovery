"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { useRun } from "@/components/run-provider";
import { percent } from "@/lib/result";
import { cn } from "@/lib/utils";
import { Heading } from "./heading";

const SENT = 100;
/** The first batch is fixed, so the server and the browser agree on it. */
const FIRST = [23, 58, 81];

export function Problem() {
  const { result } = useRun();
  const [batch, setBatch] = useState({ n: 0, replied: FIRST });
  const [stage, setStage] = useState<"rest" | "waiting" | "play">("rest");
  const grid = useRef<HTMLDivElement>(null);

  // Clear the table while it is off screen, then deal the envelopes in front of the visitor.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let armed = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!armed && !entry.isIntersecting) {
          armed = true;
          setStage("waiting");
        } else if (armed && entry.intersectionRatio > 0.3) {
          setStage("play");
          observer.disconnect();
        }
      },
      { threshold: [0, 0.31] },
    );
    observer.observe(grid.current!);
    return () => observer.disconnect();
  }, []);

  const send = () => {
    const replied = Array.from({ length: SENT }, (_, i) => i).filter(() => Math.random() < result.baseRate);
    setBatch((b) => ({ n: b.n + 1, replied }));
    setStage("play");
  };
  const count = batch.replied.length;

  return (
    <section id="problem" className="shell grid gap-x-16 gap-y-12 py-24 lg:grid-cols-2 lg:py-36">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <Heading className="max-w-[14ch]">Most mail goes to people who will never answer</Heading>
        <div className="mt-7 max-w-[56ch] space-y-4 text-lg leading-[1.6] text-pretty text-ink-2">
          <p>
            In direct mail, only a few people in every hundred reply, and often far fewer. Every letter to someone who
            won’t is wasted money.
          </p>
          <p>
            Analysts hunt for groups worth skipping by hand. Explore the data, guess a rule, test it, repeat. It is slow,
            it misses combinations of traits, and one bad column can quietly ruin the answer.
          </p>
          <p>
            A good segment has a rule you can read, a response rate well below normal, enough people to matter, and the
            same behaviour in every mailing.
          </p>
        </div>
      </div>

      <div>
        <div
          ref={grid}
          key={batch.n}
          role="img"
          aria-label={`${SENT} envelopes. ${count} came back with a reply.`}
          className={cn("deal grid grid-cols-10 gap-x-2 gap-y-3 pt-4 sm:gap-x-3.5 sm:gap-y-5", stage)}
        >
          {Array.from({ length: SENT }, (_, i) => {
            const replied = batch.replied.includes(i);
            return (
              <svg
                key={i}
                viewBox="0 0 40 28"
                overflow="visible"
                style={{ "--i": i } as CSSProperties}
                className={cn("envelope w-full", replied ? "replied text-ink" : "text-ink/35")}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              >
                {replied && (
                  <>
                    <path d="M1 9 20 -8 39 9" fill="var(--raised)" />
                    <clipPath id={`mouth-${i}`}>
                      <path d="M0-20h40v46H0z" />
                    </clipPath>
                    <g clipPath={`url(#mouth-${i})`}>
                    <g className="letter">
                      <path d="M6 27V-7h28v34z" fill="var(--blue)" stroke="none" />
                      <path d="M11 0h18M11 6h12" stroke="var(--page)" strokeWidth="2" />
                    </g>
                    </g>
                  </>
                )}
                <path d={replied ? "M1 9v18h38V9L20 21z" : "M1 1h38v26H1z"} fill="var(--raised)" />
                {!replied && <path d="m1 1 19 14L39 1" />}
              </svg>
            );
          })}
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
          <p role="status" className="font-display text-[1.625rem] leading-tight font-medium tracking-[-0.025em]">
            {SENT} sent, {count === 0 ? "nobody" : count} wrote back
          </p>
          <Button variant="outline" onClick={send}>
            Send another hundred
          </Button>
        </div>
        <p className="mt-4 max-w-[56ch] text-sm leading-normal text-pretty text-ink-2">
          Each press draws a hundred made-up people at your last run’s base rate, {percent(result.baseRate)}.
        </p>
      </div>
    </section>
  );
}

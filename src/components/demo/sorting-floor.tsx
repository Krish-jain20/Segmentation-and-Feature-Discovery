"use client";

import { useEffect, useRef, useState } from "react";
import CountUp from "@/components/third-party/count-up";
import { useRun } from "@/components/run-provider";
import { ruleName, whole } from "@/lib/result";
import { cn } from "@/lib/utils";
import { MailScene } from "./mail-scene";

const MOST_LETTERS = 3000;

/** People per letter: a round number that keeps the floor to three thousand letters. */
function perLetter(people: number) {
  for (let size = 1; ; size *= 10) for (const step of [1, 2, 5]) if (people / (size * step) <= MOST_LETTERS) return size * step;
}

function Label({ name, people, note }: { name: string; people: number; note: string }) {
  const first = useRef(people);
  return (
    <div>
      <p className="font-display text-[clamp(1.75rem,3.2vw,2.625rem)] leading-none font-medium tracking-[-0.03em]">
        {name}{" "}
        <CountUp from={first.current} to={people} mode="roll" duration={1.2} separator="," trigger="load" />
      </p>
      <p className="mt-1.5 text-[0.9375rem] text-white/75">{note}</p>
    </div>
  );
}

export function SortingFloor() {
  const { mode, view, own, running, verdict } = useRun();
  const [raised, setRaised] = useState<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scene = useRef<MailScene | null>(null);
  const people = view?.people ?? own.profile?.rows ?? 0;
  // Rows without an outcome are left out of a run, so letters are sized by the whole file.
  const size = perLetter(mode === "own" ? (own.profile?.rows ?? 0) : people);
  const letters = Math.round((mode === "own" ? (own.profile?.rows ?? 0) : people) / size);
  const skip = view && Math.round(view.picked / size);
  const load = `${mode} ${mode === "own" ? own.fileName : ""} ${letters}`;
  const latest = useRef({ skip, load, letters });
  latest.current = { skip, load, letters };
  const wasRunning = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mail = new MailScene(canvas, latest.current.letters, latest.current.skip, still);
    scene.current = mail;
    // Three thousand letters are not worth drawing until they are close to view.
    let near = false;
    const resize = new ResizeObserver(() => near && mail.draw());
    const approach = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        approach.disconnect();
        near = true;
        mail.draw();
      },
      { rootMargin: "400px" },
    );
    approach.observe(canvas);
    resize.observe(canvas);
    // Sort the first run in front of the visitor, once they can see it.
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        if (!wasRunning.current && latest.current.skip !== null) mail.finish(latest.current.skip, true);
      },
      { threshold: 0.25 },
    );
    seen.observe(canvas);
    return () => {
      approach.disconnect();
      seen.disconnect();
      resize.disconnect();
      mail.destroy();
    };
  }, []);

  // A different file, or a switch between example and file, clears the floor and fills it again.
  const loaded = useRef(load);
  useEffect(() => {
    if (loaded.current === load) return;
    loaded.current = load;
    wasRunning.current = false;
    setRaised(null);
    scene.current?.replace(latest.current.letters, latest.current.skip);
  }, [load]);

  useEffect(() => {
    if (running) {
      wasRunning.current = true;
      setRaised(null);
      scene.current?.start();
    } else if (wasRunning.current && latest.current.skip !== null) {
      scene.current?.finish(latest.current.skip);
    }
  }, [running, view]);

  const segments = mode === "own" && view ? view.segments : [];
  const group = raised === null ? undefined : segments[raised];
  useEffect(() => {
    scene.current?.show(
      group
        ? {
            fromSkip: Math.max(1, Math.round(group.inPicked! / size)) * (group.inPicked ? 1 : 0),
            fromMail: Math.round((group.size - group.inPicked!) / size),
            end: raised === 1,
          }
        : null,
    );
  }, [group, raised, size]);

  const low = view?.direction !== "high";
  const rejected = verdict === "Reject";
  return (
    <figure className="flex h-full flex-col text-white">
      <div className="flex min-h-[4.25rem] justify-between gap-6">
        {mode === "example" ? (
          <>
            <Label key="mail" name="Mail" people={people - view!.picked} note="Keep writing" />
            <Label key="skip" name="Skip" people={view!.picked} note={rejected ? "On hold: rejected" : "Stop writing"} />
          </>
        ) : view ? (
          <>
            <Label key="rest" name="Rest" people={people - view.picked} note="Everyone else" />
            <Label
              key="picked"
              name={low ? "Skip" : "Focus"}
              people={view.picked}
              note={rejected ? "On hold: rejected" : low ? "Least likely to say yes" : "Most likely to say yes"}
            />
          </>
        ) : people > 0 ? (
          <Label key="all" name="Rows" people={people} note="Not sorted yet" />
        ) : (
          <p className="font-display text-[clamp(1.75rem,3.2vw,2.625rem)] leading-none font-medium tracking-[-0.03em]">
            {own.reading ? "Reading your file" : "Ready for your file"}
          </p>
        )}
      </div>
      <canvas
        ref={canvasRef}
        aria-hidden
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const box = e.currentTarget.getBoundingClientRect();
          scene.current?.point(e.clientX - box.left, e.clientY - box.top);
        }}
        onPointerLeave={() => scene.current?.leave()}
        className="mt-2 block h-[17rem] w-full min-w-0 grow sm:h-[23rem] lg:h-[24rem]"
      />
      {segments.length > 0 && (
        <div className={cn("mt-3 transition-opacity duration-300", running && "opacity-40")}>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Lift a group out of the pile">
            {segments.map((s, i) => (
              <button
                key={ruleName(s)}
                type="button"
                disabled={running}
                aria-pressed={raised === i}
                onClick={() => setRaised(i)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setRaised(i)}
                onFocus={() => setRaised(i)}
                style={{ "--delay": `${i * 70}ms` } as React.CSSProperties}
                className={cn(
                  "arrive min-h-11 cursor-pointer rounded-xl px-4 transition-colors duration-150 focus-visible:outline-white",
                  raised === i ? "bg-white text-[#14181d]" : "bg-white/12 hover:bg-white/20",
                )}
              >
                Group {i + 1}
              </button>
            ))}
          </div>
          <p role="status" className="mt-3 min-h-[2lh] max-w-[60ch] leading-snug text-pretty [overflow-wrap:anywhere]">
            {group ? `${ruleName(group)}. ${whole(group.size)} people.` : "Pick a group to lift its letters out of the pile."}
          </p>
        </div>
      )}
      <figcaption className="mt-4 text-sm leading-normal text-pretty text-white/75">
        {letters === 0
          ? "Each row in your file becomes part of a letter on this floor."
          : `A drawing of the result, not one mark per person. Each letter stands for ${size === 1 ? "one person" : `${whole(size)} people`}. `}
        {letters > 0 && view && `${low ? "Skip" : "Focus"} is the ${view.segments.length === 1 ? "one group found" : "top two groups, with nobody counted twice"}.`}
      </figcaption>
    </figure>
  );
}

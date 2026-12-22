"use client";

import { useEffect, useRef } from "react";
import CountUp from "@/components/third-party/count-up";
import { useRun } from "@/components/run-provider";
import { peopleToSkip } from "@/lib/result";
import { MailScene } from "./mail-scene";

const PER_LETTER = 20;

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
  const { result, running, verdict } = useRun();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scene = useRef<MailScene | null>(null);
  const skip = peopleToSkip(result);
  const skipLetters = Math.round(skip / PER_LETTER);
  const totalLetters = Math.round(result.people / PER_LETTER);
  const latest = useRef(skipLetters);
  latest.current = skipLetters;
  const wasRunning = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mail = new MailScene(canvas, totalLetters, latest.current, still);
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
        if (!wasRunning.current) mail.finish(latest.current, true);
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
  }, [totalLetters]);

  useEffect(() => {
    if (running) {
      wasRunning.current = true;
      scene.current?.start();
    } else if (wasRunning.current) {
      scene.current?.finish(latest.current);
    }
  }, [running, result]);

  return (
    <figure className="flex h-full flex-col text-white">
      <div className="flex justify-between gap-6">
        <Label name="Mail" people={result.people - skip} note="Keep writing" />
        <Label name="Skip" people={skip} note={verdict === "Reject" ? "On hold: rejected" : "Stop writing"} />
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
      <figcaption className="mt-4 text-sm leading-normal text-pretty text-white/75">
        A drawing of the result, not one mark per person. Each letter stands for {PER_LETTER} people. Skip is the top two
        groups, with nobody counted twice.
      </figcaption>
    </figure>
  );
}

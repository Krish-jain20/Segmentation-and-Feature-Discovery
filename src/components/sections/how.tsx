"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BriefFigure, CombineFigure, CutFigure, DriversFigure, MailingsFigure, ReviewFigure } from "./how-figures";
import { Heading } from "./heading";

const STEPS: { title: string; text: string; file: string; figure: ReactNode }[] = [
  {
    title: "Write the run spec",
    text: "Claude inspects the data and its dictionary, then proposes the outcome, the columns to use and the ones to ban. A person confirms.",
    file: "config.json",
    figure: <BriefFigure />,
  },
  {
    title: "Cut on one trait",
    text: "Shallow decision trees find where each trait splits the population. This sets the base rate.",
    file: "tree_cuts.py, scikit-learn",
    figure: <CutFigure />,
  },
  {
    title: "Search combinations",
    text: "A beam search tests rules of up to three conditions and ranks them by distance from the base rate, weighted by size.",
    file: "subgroup_search.py, pysubgroup",
    figure: <CombineFigure />,
  },
  {
    title: "Check every mailing",
    text: "Each top rule must stay below the base rate in every mailing wave.",
    file: "stability.py",
    figure: <MailingsFigure />,
  },
  {
    title: "Ask what drives it",
    text: "A boosted model and SHAP values rank which traits move the outcome.",
    file: "drivers.py, SHAP",
    figure: <DriversFigure />,
  },
  {
    title: "Review independently",
    text: "A second skill audits the files without re-running anything.",
    file: "segment-discovery-reviewer",
    figure: <ReviewFigure />,
  },
];

export function How() {
  const list = useRef<HTMLOListElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const track = useRef<SVGPathElement>(null);
  const line = useRef<SVGPathElement>(null);
  const letter = useRef<SVGGElement>(null);

  // The route bends past each step. anime.js draws it, and a letter travels along it, as the page scrolls.
  useEffect(() => {
    const host = list.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stop = () => {};
    let cancelled = false;

    const lay = async () => {
      stop();
      const { width, height } = svg.current!.getBoundingClientRect();
      const middle = width / 2;
      const bend = width > 60 ? 34 : 7;
      const top = host.getBoundingClientRect().top;
      const stops = [...host.querySelectorAll(":scope > li")].map((li) => {
        const box = li.getBoundingClientRect();
        return box.top - top + box.height / 2;
      });
      let d = `M${middle} 0`;
      let y = 0;
      stops.forEach((next, i) => {
        const side = middle + (i % 2 ? -bend : bend);
        d += ` C${middle} ${y + (next - y) * 0.5} ${side} ${y + (next - y) * 0.5} ${side} ${next}`;
        const leave = next + ((stops[i + 1] ?? height) - next) / 2;
        d += ` C${side} ${next + (leave - next) * 0.6} ${middle} ${leave - (leave - next) * 0.4} ${middle} ${leave}`;
        y = leave;
      });
      d += ` L${middle} ${height}`;
      svg.current!.setAttribute("viewBox", `0 0 ${width} ${height}`);
      track.current!.setAttribute("d", d);
      line.current!.setAttribute("d", d);
      if (still) return;

      const { animate, onScroll, svg: draw } = await import("animejs");
      if (cancelled) return;
      const sync = () => onScroll({ target: host, enter: "center top", leave: "center bottom", sync: 0.6 });
      const [drawn] = draw.createDrawable(line.current!);
      const path = draw.createMotionPath(line.current!);
      const drawing = animate(drawn, { draw: ["0 0", "0 1"], ease: "linear", autoplay: sync() });
      const travel = animate(letter.current!, {
        translateX: path.translateX,
        translateY: path.translateY,
        ease: "linear",
        autoplay: sync(),
      });
      letter.current!.style.opacity = "1";
      stop = () => {
        drawing.revert();
        travel.revert();
      };
    };

    let size = "";
    const observer = new ResizeObserver(() => {
      const next = `${host.clientWidth}x${host.clientHeight}`;
      if (next !== size) {
        size = next;
        void lay();
      }
    });
    observer.observe(host);
    return () => {
      cancelled = true;
      observer.disconnect();
      stop();
    };
  }, []);

  return (
    <section id="how" className="shell py-24 lg:py-32">
      <Heading className="max-w-[17ch]">Claude plans and explains. Code does the maths.</Heading>
      <p className="mt-7 max-w-[62ch] text-lg leading-[1.6] text-pretty text-ink-2">
        The skill is a set of written instructions for Claude Code, plus small Python tools. The agent never makes up a
        statistic: every number is read from a file that a tool wrote.
      </p>
      <div className="relative mt-14 lg:mt-20">
        <svg
          ref={svg}
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 h-full w-7 overflow-visible lg:left-1/2 lg:w-32 lg:-translate-x-1/2"
          fill="none"
        >
          <path ref={track} stroke="var(--ink)" strokeOpacity="0.14" strokeWidth="2" />
          <path ref={line} stroke="var(--ink)" strokeWidth="2.5" />
          <g ref={letter} className="opacity-0">
            <g stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" transform="translate(-17 -12)">
              <path d="M0 0h34v24H0z" fill="var(--raised)" />
              <path d="m0 0 17 13L34 0" />
            </g>
          </g>
        </svg>
        <ol ref={list} className="space-y-14 lg:space-y-24">
        {STEPS.map((step, i) => (
          <li
            key={step.title}
            className="grid items-center gap-y-6 pl-11 lg:grid-cols-[minmax(0,1fr)_8rem_minmax(0,1fr)] lg:pl-0"
          >
            <div className={cn("lg:row-start-1", i % 2 ? "lg:col-start-3" : "lg:col-start-1")}>
              <h3 className="text-[clamp(1.625rem,2.6vw,2.25rem)] leading-[1.08] tracking-[-0.03em]">{step.title}</h3>
              <p className="mt-3 max-w-[44ch] text-lg leading-[1.55] text-pretty text-ink-2">{step.text}</p>
              <p className="mt-3 font-mono text-[0.9375rem]">{step.file}</p>
            </div>
            <div className={cn("rise lg:row-start-1", i % 2 ? "lg:col-start-1" : "lg:col-start-3")}>{step.figure}</div>
          </li>
        ))}
        </ol>
      </div>
    </section>
  );
}

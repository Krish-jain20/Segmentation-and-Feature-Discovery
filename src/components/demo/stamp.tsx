import type { Verdict } from "@engine";
import { cn } from "@/lib/utils";

/** The page's one rubber stamp. Red ink means something failed. */
export function Stamp({ verdict, failed }: { verdict: Verdict; failed: boolean }) {
  return (
    <div className={cn("relative w-fit origin-center my-1 -rotate-[4deg]", failed ? "text-red" : "text-ink")}>
      <svg aria-hidden className="absolute size-0">
        <filter id="stamp-ink" x="-5%" y="-10%" width="110%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="4" result="wobble" />
          <feDisplacementMap in="SourceGraphic" in2="wobble" scale="1.6" result="edge" />
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="9" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 5.35" result="grain" />
          <feComposite in="edge" in2="grain" operator="in" />
        </filter>
      </svg>
      <p
        className="rounded-[7px] border-[3.5px] border-current p-[3px] font-display text-[clamp(1.375rem,6.4vw,2rem)] lg:text-[1.9rem] leading-none font-medium tracking-[-0.02em]"
        style={{ filter: "url(#stamp-ink)" }}
      >
        <span className="block rounded-[3px] border-[1.5px] border-current px-[0.42em] pt-[0.34em] pb-[0.4em] [-webkit-text-stroke:0.022em_currentColor] whitespace-nowrap">
          {verdict}
        </span>
      </p>
    </div>
  );
}

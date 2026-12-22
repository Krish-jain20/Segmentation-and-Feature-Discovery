import { Fragment, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** A section heading whose words settle into place as it scrolls into view. */
export function Heading({ id, children, className }: { id?: string; children: string; className?: string }) {
  return (
    <h2 id={id} className={cn("words text-[clamp(2.125rem,4.4vw,3.75rem)] leading-[1.02] tracking-[-0.04em]", className)}>
      {children.split(" ").map((word, i) => (
        <Fragment key={i}>
          <span>
            <span style={{ "--i": i } as CSSProperties}>{word}</span>
          </span>{" "}
        </Fragment>
      ))}
    </h2>
  );
}

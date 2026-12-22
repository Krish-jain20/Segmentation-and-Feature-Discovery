import type { CSSProperties } from "react";

/** Where a .fx element starts from, and how long it waits, inside a .scene. */
export const from = (transform: string, delay = 0, opacity = 1) =>
  ({ "--from": transform, "--delay": `${delay}ms`, "--from-opacity": opacity }) as CSSProperties;

export const rise = (i: number) => from("translateY(18px)", 100 + i * 90, 0);
export const growX = (i: number) => from("scaleX(0)", 100 + i * 90);

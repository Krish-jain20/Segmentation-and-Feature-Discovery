"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Spread onto a .scene element. "on" is the finished state, and the one the
 * server renders, so nothing needs a script or a scroll to be readable. Once a
 * scene is off screen it resets to "off", and it plays when the visitor reaches it.
 */
export function useStage<T extends Element>(amount = 0.5) {
  const ref = useRef<T>(null);
  const [stage, setStage] = useState<"on" | "off">("on");

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) setStage("off");
        else if (entry.intersectionRatio >= amount) setStage("on");
      },
      { threshold: [0, amount] },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, [amount]);

  return { ref, "data-stage": stage };
}

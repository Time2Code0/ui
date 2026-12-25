"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "cn";
import { useInView, useReducedMotion } from "motion/react";

const LEAD_LINES = 2;
const STEP_INTERVAL = 2800;
const VISIBLE_LINES = 14;

export function AnimatedCode({
  children,
  lineCount,
  stops,
}: {
  children: React.ReactNode;
  lineCount: number;
  stops: number[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.5 });
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const isPlaying = inView && reduceMotion !== true && stops.length > 1;

  useEffect(() => {
    const interval = isPlaying
      ? setInterval(() => {
          setIndex((current) => (current + 1) % stops.length);
        }, STEP_INTERVAL)
      : undefined;

    return () => {
      clearInterval(interval);
    };
  }, [isPlaying, stops.length]);

  const start = stops[index] ?? 0;

  const offset = Math.max(
    0,
    Math.min(start - LEAD_LINES, lineCount - VISIBLE_LINES)
  );

  const codeStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--code-height": `calc(${VISIBLE_LINES} * var(--code-line))`,
    "--code-line": "1.5rem",
    "--code-offset": `calc(${-offset} * var(--code-line))`,
  };

  return (
    <div
      aria-hidden="true"
      className="relative h-(--code-height) overflow-hidden mask-t-from-88% mask-r-from-80% mask-b-from-70% font-mono text-2sm leading-(--code-line)"
      ref={ref}
      style={codeStyle}
    >
      <div
        className={cn(
          "w-max translate-y-(--code-offset) ps-2 transition-transform ease-glide motion-reduce:transition-none",
          index === 0 ? "duration-1200" : "duration-700",
          "[&_.line]:[counter-increment:line] [&_code]:[counter-reset:line]",
          "[&_.line]:before:me-6 [&_.line]:before:inline-block [&_.line]:before:w-7 [&_.line]:before:text-end [&_.line]:before:text-foreground/30 [&_.line]:before:content-[counter(line)]",
          "[&_span]:text-(--shiki-light) dark:[&_span]:text-(--shiki-dark)"
        )}
      >
        {children}
      </div>
    </div>
  );
}

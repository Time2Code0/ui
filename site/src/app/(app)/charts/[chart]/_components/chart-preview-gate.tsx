"use client";

import type { ReactNode } from "react";
import type { ChartExamplePreviewLayout } from "./chart-example-preview";

import { useRef } from "react";

import { cn } from "cn";
import { useInView } from "motion/react";

import { ChartExamplePreviewFrame } from "./chart-example-preview";

const placeholderClassNames = {
  cartesian: "aspect-2/1",
  compact: "aspect-square",
  funnel: "aspect-square",
  heatmap: "h-40",
  inline: "h-28",
  "time-series": "aspect-2/1",
  wide: "aspect-video",
} satisfies Record<ChartExamplePreviewLayout, string>;

function ChartPreviewPlaceholder({
  layout,
}: {
  layout: ChartExamplePreviewLayout;
}) {
  return (
    <div
      aria-hidden
      className={cn("relative w-full", placeholderClassNames[layout])}
    />
  );
}

/**
 * Chart gallery preview that only mounts its chart once it nears the viewport
 * (so entrance animations run when seen, not at page load), then stays mounted.
 */
export function ChartPreviewGate({
  layout = "cartesian",
  previewRole = "example",
  children,
}: {
  layout?: ChartExamplePreviewLayout;
  previewRole?: "hero" | "example";
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const inView = useInView(ref, {
    margin: "80px 0px",
    once: true,
  });

  return (
    <ChartExamplePreviewFrame
      layout={layout}
      previewRole={previewRole}
      ref={ref}
    >
      {inView ? children : <ChartPreviewPlaceholder layout={layout} />}
    </ChartExamplePreviewFrame>
  );
}

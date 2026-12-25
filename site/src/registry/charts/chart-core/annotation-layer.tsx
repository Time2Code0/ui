"use client";

import type { ReactNode } from "react";

import { motion } from "motion/react";

import { useChartStable } from "./chart-context";
import { isReferenceAreaVisiblePhase } from "./y-domain-utils";

const ENTER_FADE_TRANSITION = { duration: 0.42, ease: "easeOut" } as const;

/** Decorative `<g>` that fades in with the series and out while the chart loads. */
export function AnnotationLayer({
  children,
  className,
  slot,
}: {
  children: ReactNode;
  className?: string;
  slot: string;
}) {
  const { chartPhase, enterTransition } = useChartStable();
  const visible = isReferenceAreaVisiblePhase(chartPhase);

  return (
    <motion.g
      animate={{ opacity: visible ? 1 : 0 }}
      aria-hidden="true"
      className={className}
      data-slot={slot}
      initial={{ opacity: 0 }}
      transition={enterTransition ?? ENTER_FADE_TRANSITION}
    >
      {children}
    </motion.g>
  );
}

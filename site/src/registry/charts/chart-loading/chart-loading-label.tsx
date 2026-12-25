"use client";

import type { Variants } from "motion/react";
import type { ComponentProps } from "react";

import { useCallback } from "react";

import { cn } from "cn";
import { motion, useReducedMotion } from "motion/react";

import {
  LINE_LOADING_PULSE_EASE,
  LOADING_LABEL_EXIT_S,
  LOADING_LABEL_EXIT_Y_PX,
} from "../chart-core/chart-phase";

export interface ChartLoadingLabelProps {
  className?: string;
  /** Animate down, fade, and blur during loading → ready handoff. */
  exiting?: boolean;
  /** Label shown centered over the chart. */
  text?: string;
}

const WHOLE_TEXT_SCRIPT_PATTERN =
  /[\u0590-\u07FF\u0860-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/u;

function ShimmeringText({
  text,
  duration = 1,
  isStopped = false,
  paused = false,
  className,
  ...props
}: ShimmeringTextProps) {
  const reducedMotion = useReducedMotion();
  const stopped = isStopped || paused || reducedMotion === true;

  const createCharVariants = useCallback(
    (charIndex: number) =>
      ({
        running: {
          color: [
            "var(--color, var(--color-foreground-muted))",
            "var(--shimmering-color, var(--color-foreground))",
            "var(--color, var(--color-foreground-muted))",
          ],
          transition: {
            delay: (charIndex * duration) / text.length,
            duration,
            ease: "easeInOut",
            repeat: Number.POSITIVE_INFINITY,
            repeatDelay: text.length * 0.05,
            repeatType: "loop",
          },
        },
        stopped: {
          color: "var(--color, var(--color-foreground-muted))",
          transition: {
            duration: duration * 0.5,
            ease: "easeOut",
          },
        },
      }) satisfies Variants,
    [duration, text.length]
  );

  if (WHOLE_TEXT_SCRIPT_PATTERN.test(text)) {
    return (
      <motion.span
        animate={
          stopped
            ? { color: "var(--color, var(--color-foreground-muted))" }
            : {
                color: [
                  "var(--color, var(--color-foreground-muted))",
                  "var(--shimmering-color, var(--color-foreground))",
                  "var(--color, var(--color-foreground-muted))",
                ],
              }
        }
        className={cn(
          "inline-block leading-none whitespace-nowrap select-none",
          className
        )}
        transition={{
          duration,
          ease: "easeInOut",
          repeat: stopped ? 0 : Number.POSITIVE_INFINITY,
        }}
        {...props}
      >
        {text}
      </motion.span>
    );
  }

  return (
    <motion.span
      className={cn(
        "inline-flex items-center leading-none select-none",
        className
      )}
      {...props}
    >
      {text.split("").map((char, index) => (
        <motion.span
          animate={stopped ? "stopped" : "running"}
          aria-hidden
          className="inline-block leading-none whitespace-pre"
          initial="stopped"
          key={index}
          variants={createCharVariants(index)}
        >
          {char}
        </motion.span>
      ))}
      <span className="sr-only">{text}</span>
    </motion.span>
  );
}

export function ChartLoadingLabel({
  text = "Loading",
  className,
  exiting = false,
}: ChartLoadingLabelProps) {
  if (!text.trim()) {
    return null;
  }

  return (
    <motion.output
      animate={{
        filter: exiting ? "blur(2px)" : "blur(0px)",
        opacity: exiting ? 0 : 1,
        y: exiting ? LOADING_LABEL_EXIT_Y_PX : 0,
      }}
      aria-live="polite"
      className={cn(
        "pointer-events-none absolute inset-0 flex items-center justify-center",
        className
      )}
      initial={false}
      transition={{
        duration: LOADING_LABEL_EXIT_S,
        ease: [...LINE_LOADING_PULSE_EASE],
      }}
    >
      <ShimmeringText
        className="text-sm font-medium tracking-normal whitespace-nowrap"
        text={text}
      />
    </motion.output>
  );
}

type ShimmeringTextProps = Omit<
  ComponentProps<typeof motion.span>,
  "children"
> & {
  text: string;
  duration?: number;
  paused?: boolean;
  isStopped?: boolean;
};

"use client";

import type { Transition } from "motion/react";

import { useEffect, useRef } from "react";

import { animate, useMotionValue } from "motion/react";

import { DEFAULT_CHART_ENTER_TRANSITION } from "./animation";

/** Drives 0→1 enter progress using the studio motion transition (spring or tween). */
export function useMountProgress(
  enterTransition: Transition | undefined,
  delaySeconds: number,
  replayKey: number | string
) {
  const progress = useMotionValue(0);
  const transitionRef = useRef(enterTransition);
  // WARNING: declare this before the tween effect, effects run in order and the tween reads the ref.
  useEffect(() => {
    transitionRef.current = enterTransition;
  });

  useEffect(() => {
    progress.set(0);

    const controls = animate(progress, 1, {
      ...(transitionRef.current ?? DEFAULT_CHART_ENTER_TRANSITION),
      delay: delaySeconds,
    });

    return () => {
      controls.stop();
    };
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- a new `replayKey` replays the animation
  }, [delaySeconds, replayKey, progress]);

  return progress;
}

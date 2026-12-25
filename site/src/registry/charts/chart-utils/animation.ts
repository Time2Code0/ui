import type { Transition } from "motion/react";

import { isNumber } from "./type-guards";

/** Default clip-reveal easing for cartesian charts. */
export const DEFAULT_ANIMATION_EASING = "cubic-bezier(0.85, 0, 0.15, 1)";

export const DEFAULT_ANIMATION_DURATION_MS = 1100;

/** Default enter transition — matches the original line chart reveal. */
export const DEFAULT_CHART_ENTER_TRANSITION = {
  duration: DEFAULT_ANIMATION_DURATION_MS / 1000,
  ease: [0.85, 0, 0.15, 1],
  type: "tween",
} satisfies Transition;

/**
 * Clip-path width reveal must use tween — spring does not reliably animate SVG width.
 */
export function clipRevealTransition(enterTransition?: Transition) {
  if (enterTransition?.type === "tween") {
    return {
      ...enterTransition,
      ease: enterTransition.ease ?? DEFAULT_CHART_ENTER_TRANSITION.ease,
    } satisfies Transition;
  }

  const duration = isNumber(enterTransition?.duration)
    ? enterTransition.duration
    : DEFAULT_ANIMATION_DURATION_MS / 1000;

  return {
    duration,
    ease: DEFAULT_CHART_ENTER_TRANSITION.ease,
    type: "tween",
  } satisfies Transition;
}

export function transitionWithDelay(
  transition: Transition | undefined,
  delaySeconds: number,
  fallback: Transition = DEFAULT_CHART_ENTER_TRANSITION
) {
  const base = transition ?? fallback;

  return { ...base, delay: delaySeconds };
}

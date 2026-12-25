"use client";

import type { ChartPhase } from "../chart-core/chart-phase";
import type { YDomain } from "../chart-core/y-domain-utils";

import { useEffect, useRef, useState } from "react";

import { animate, useReducedMotion } from "motion/react";

import {
  DEFAULT_Y_DOMAIN,
  LINE_LOADING_PULSE_EASE,
} from "../chart-core/chart-phase";
import {
  domainsEqual,
  isYDomainTweenPhase,
  resolveAnimatedYDestinationDomains,
  shouldTweenYDomain,
} from "../chart-core/y-domain-utils";

function lerpDomain(from: YDomain, to: YDomain, progress: number) {
  return [
    from[0] + (to[0] - from[0]) * progress,
    from[1] + (to[1] - from[1]) * progress,
  ] satisfies YDomain;
}

function snapDomains(
  domains: Record<string, YDomain>,
  setAnimatedByAxis: (domains: Record<string, YDomain>) => void,
  animatedRef: { current: Record<string, YDomain> }
) {
  if (domainsEqual(animatedRef.current, domains)) {
    return;
  }

  setAnimatedByAxis(domains);
  animatedRef.current = domains;
}

function tweenDomains({
  destination,
  durationMs,
  enabled,
  reducedMotion,
  animatedRef,
  setAnimatedByAxis,
  onSettled,
}: {
  destination: Record<string, YDomain>;
  durationMs: number;
  enabled: boolean;
  reducedMotion: boolean | null;
  animatedRef: { current: Record<string, YDomain> };
  setAnimatedByAxis: (domains: Record<string, YDomain>) => void;
  onSettled?: () => void;
}) {
  if (domainsEqual(animatedRef.current, destination)) {
    onSettled?.();

    return null;
  }

  if (!enabled || reducedMotion === true) {
    snapDomains(destination, setAnimatedByAxis, animatedRef);
    onSettled?.();

    return null;
  }

  const axisIds = Object.keys(destination);
  const fromSnapshot = animatedRef.current;

  let needsTween = false;

  for (const axisId of axisIds) {
    const from =
      fromSnapshot[axisId] ?? destination[axisId] ?? DEFAULT_Y_DOMAIN;

    const to = destination[axisId] ?? from;

    if (shouldTweenYDomain(from, to)) {
      needsTween = true;
      break;
    }
  }

  if (!needsTween) {
    snapDomains(destination, setAnimatedByAxis, animatedRef);
    onSettled?.();

    return null;
  }

  const fromByAxis: Record<string, YDomain> = {};

  for (const axisId of axisIds) {
    fromByAxis[axisId] =
      fromSnapshot[axisId] ?? destination[axisId] ?? DEFAULT_Y_DOMAIN;
  }

  const control = animate(0, 1, {
    duration: durationMs / 1000,
    ease: [...LINE_LOADING_PULSE_EASE],
    onComplete: () => {
      snapDomains(destination, setAnimatedByAxis, animatedRef);
      onSettled?.();
    },
    onUpdate: (progress) => {
      const next: Record<string, YDomain> = {};

      for (const axisId of axisIds) {
        const from =
          fromByAxis[axisId] ?? destination[axisId] ?? DEFAULT_Y_DOMAIN;

        const to = destination[axisId] ?? from;
        next[axisId] = shouldTweenYDomain(from, to)
          ? lerpDomain(from, to, progress)
          : to;
      }

      animatedRef.current = next;
      setAnimatedByAxis(next);
    },
  });

  return control;
}

export interface UseAnimatedYDomainsOptions {
  chartPhase: ChartPhase;
  durationMs: number;
  enabled: boolean;
  onSettled?: () => void;
  skeletonByAxis: Record<string, YDomain>;
  targetByAxis: Record<string, YDomain>;
  /** When true, tweens y-domains on target changes while the chart is in the ready phase (e.g. brush zoom). */
  tweenOnTargetChange?: boolean;
}

export function useAnimatedYDomains({
  enabled,
  durationMs,
  chartPhase,
  skeletonByAxis,
  targetByAxis,
  onSettled,
  tweenOnTargetChange = false,
}: UseAnimatedYDomainsOptions) {
  const reducedMotion = useReducedMotion();

  const destinationByAxis = resolveAnimatedYDestinationDomains(
    chartPhase,
    skeletonByAxis,
    targetByAxis
  );

  const destinationRef = useRef(destinationByAxis);
  const skeletonRef = useRef(skeletonByAxis);
  const targetRef = useRef(targetByAxis);

  const [animatedByAxis, setAnimatedByAxis] = useState(destinationByAxis);
  const animatedRef = useRef(animatedByAxis);
  const prevPhaseRef = useRef(chartPhase);
  const onSettledRef = useRef(onSettled);

  // WARNING: declare this before the tween effects, effects run in order and they read the refs.
  useEffect(() => {
    destinationRef.current = destinationByAxis;
    skeletonRef.current = skeletonByAxis;
    targetRef.current = targetByAxis;
    onSettledRef.current = onSettled;
  });

  useEffect(() => {
    animatedRef.current = animatedByAxis;
  }, [animatedByAxis]);

  useEffect(() => {
    const phaseChanged = prevPhaseRef.current !== chartPhase;
    prevPhaseRef.current = chartPhase;

    let control: ReturnType<typeof tweenDomains> = null;

    if (phaseChanged && isYDomainTweenPhase(chartPhase)) {
      control = tweenDomains({
        animatedRef,
        destination: destinationRef.current,
        durationMs,
        enabled,
        onSettled: () => {
          onSettledRef.current?.();
        },
        reducedMotion,
        setAnimatedByAxis,
      });
    } else if (phaseChanged) {
      const usesSkeleton = chartPhase === "exiting" || chartPhase === "loading";

      snapDomains(
        usesSkeleton ? skeletonRef.current : targetRef.current,
        setAnimatedByAxis,
        animatedRef
      );
    }

    return () => {
      control?.stop();
    };
  }, [chartPhase, durationMs, enabled, reducedMotion]);

  const targetSignature = JSON.stringify(targetByAxis);
  const prevTargetSignatureRef = useRef(targetSignature);

  useEffect(() => {
    const inLivePhase = chartPhase === "ready" || chartPhase === "revealing";
    const targetChanged = prevTargetSignatureRef.current !== targetSignature;
    prevTargetSignatureRef.current = targetSignature;

    let control: ReturnType<typeof tweenDomains> = null;

    if (targetChanged && tweenOnTargetChange && chartPhase === "ready") {
      control = tweenDomains({
        animatedRef,
        destination: targetRef.current,
        durationMs,
        enabled,
        onSettled: () => {
          onSettledRef.current?.();
        },
        reducedMotion,
        setAnimatedByAxis,
      });
    } else if (targetChanged && inLivePhase) {
      snapDomains(targetRef.current, setAnimatedByAxis, animatedRef);
    }

    return () => {
      control?.stop();
    };
  }, [
    chartPhase,
    durationMs,
    enabled,
    reducedMotion,
    targetSignature,
    tweenOnTargetChange,
  ]);

  return animatedByAxis;
}

"use client";

import type { ChartPhase, ChartStatus } from "../chart-core/chart-phase";
import type { ChartDatum } from "../chart-utils/chart-data";

import { useCallback, useEffect, useState } from "react";

import { resolveRestingChartPhase } from "../chart-core/chart-phase";

export interface UseChartPhaseOrchestratorOptions {
  animationDuration: number;
  chartStatus: ChartStatus;
  /** Signature of motion URL state — replays clip reveal in Studio. */
  revealSignature?: string;
  skeletonData: ChartDatum[];
  /** Skip mount/signature enter reveal (static docs previews). */
  skipEnterReveal?: boolean;
  targetData: ChartDatum[];
  yDomainTweenDuration: number;
}

function resolveInitialChartPhase(
  chartStatus: ChartStatus,
  skipEnterReveal: boolean
) {
  if (chartStatus === "ready" && !skipEnterReveal) {
    return "revealing" satisfies ChartPhase;
  }

  return resolveRestingChartPhase(chartStatus);
}

function resolvePlotData<T>(
  chartPhase: ChartPhase,
  chartStatus: ChartStatus,
  skeletonData: T,
  targetData: T
) {
  if (chartPhase === "exiting") {
    return skeletonData;
  }

  if (chartPhase === "loading" && chartStatus === "loading") {
    return skeletonData;
  }

  return targetData;
}

interface PhaseInputs {
  animationDuration: number;
  chartPhase: ChartPhase;
  chartStatus: ChartStatus;
  revealSignature: string;
  skipEnterReveal: boolean;
}

interface PhaseTransition {
  bumpConceal: boolean;
  bumpReveal: boolean;
  nextPhase: ChartPhase;
  resetLoaded: boolean;
}

function phaseInputsEqual(a: PhaseInputs, b: PhaseInputs) {
  return (
    a.chartStatus === b.chartStatus &&
    a.chartPhase === b.chartPhase &&
    a.animationDuration === b.animationDuration &&
    a.revealSignature === b.revealSignature &&
    a.skipEnterReveal === b.skipEnterReveal
  );
}

function resolveStatusTransition(
  prevStatus: ChartStatus,
  chartStatus: ChartStatus,
  animationDuration: number,
  yDomainTweenDuration: number
) {
  if (chartStatus === "ready" && prevStatus === "loading") {
    if (animationDuration > 0) {
      return { conceal: false, phase: "exiting" } satisfies {
        phase: ChartPhase;
        conceal: boolean;
      } | null;
    }

    return {
      conceal: false,
      phase: yDomainTweenDuration <= 0 ? "revealing" : "gridTweenReady",
    } satisfies { phase: ChartPhase; conceal: boolean } | null;
  }

  if (chartStatus === "loading" && prevStatus === "ready") {
    if (animationDuration > 0) {
      return { conceal: true, phase: "exitingReady" } satisfies {
        phase: ChartPhase;
        conceal: boolean;
      } | null;
    }

    return {
      conceal: false,
      phase: yDomainTweenDuration <= 0 ? "loading" : "gridTweenLoading",
    } satisfies { phase: ChartPhase; conceal: boolean } | null;
  }

  return null;
}

function shouldReplayReveal(prev: PhaseInputs, next: PhaseInputs) {
  if (next.skipEnterReveal || next.chartStatus !== "ready") {
    return false;
  }

  if (next.chartPhase !== "ready") {
    return false;
  }

  return (
    prev.animationDuration !== next.animationDuration ||
    prev.revealSignature !== next.revealSignature ||
    prev.skipEnterReveal !== next.skipEnterReveal
  );
}

function resolvePhaseTransition(
  prev: PhaseInputs,
  next: PhaseInputs,
  yDomainTweenDuration: number
) {
  let nextPhase = next.chartPhase;
  let resetLoaded = false;
  let bumpConceal = false;

  if (prev.chartStatus === next.chartStatus) {
    if (shouldReplayReveal(prev, next)) {
      nextPhase = "revealing";
      resetLoaded = true;
    }
  } else {
    const status = resolveStatusTransition(
      prev.chartStatus,
      next.chartStatus,
      next.animationDuration,
      yDomainTweenDuration
    );

    if (status) {
      nextPhase = status.phase;
      resetLoaded = true;
      bumpConceal = status.conceal;
    }
  }

  const bumpReveal =
    nextPhase === "revealing" &&
    (prev.chartPhase !== "revealing" ||
      nextPhase !== next.chartPhase ||
      prev.animationDuration !== next.animationDuration);

  return {
    bumpConceal,
    bumpReveal,
    nextPhase,
    resetLoaded,
  } satisfies PhaseTransition;
}

/**
 * Visual lifecycle state machine for time-series charts.
 *
 * Transitions driven by props (status flips, motion replays) are applied
 * during render with the "store previous props in state" pattern instead of
 * `useEffect` + `setState`, so each transition costs one render rather than a
 * commit followed by a cascading re-render (React Compiler
 * `react-hooks/set-state-in-effect`). Transitions driven by animations
 * (`notify*`) use functional updates, so no ref mirrors of the phase are read
 * during render.
 */
export function useChartPhaseOrchestrator({
  chartStatus,
  targetData,
  skeletonData,
  animationDuration,
  yDomainTweenDuration,
  revealSignature = "",
  skipEnterReveal = false,
}: UseChartPhaseOrchestratorOptions) {
  const [chartPhase, setChartPhase] = useState<ChartPhase>(() =>
    resolveInitialChartPhase(chartStatus, skipEnterReveal)
  );

  const [revealEpoch, setRevealEpoch] = useState(() =>
    chartStatus === "ready" && !skipEnterReveal ? 1 : 0
  );

  const [concealEpoch, setConcealEpoch] = useState(0);

  const [isLoaded, setIsLoaded] = useState(
    () => chartStatus === "ready" && skipEnterReveal
  );

  const [prev, setPrev] = useState<PhaseInputs>({
    animationDuration,
    chartPhase,
    chartStatus,
    revealSignature,
    skipEnterReveal,
  });

  const current: PhaseInputs = {
    animationDuration,
    chartPhase,
    chartStatus,
    revealSignature,
    skipEnterReveal,
  };

  if (!phaseInputsEqual(prev, current)) {
    const transition = resolvePhaseTransition(
      prev,
      current,
      yDomainTweenDuration
    );

    if (transition.resetLoaded) {
      setIsLoaded(false);
    }

    if (transition.bumpConceal) {
      setConcealEpoch((epoch) => epoch + 1);
    }

    if (transition.bumpReveal) {
      setRevealEpoch((epoch) => epoch + 1);
    }

    if (transition.nextPhase !== chartPhase) {
      setChartPhase(transition.nextPhase);
    }

    setPrev({ ...current, chartPhase: transition.nextPhase });
  }

  const plotData = resolvePlotData(
    chartPhase,
    chartStatus,
    skeletonData,
    targetData
  );

  const notifyLoadingPulseComplete = useCallback(() => {
    setChartPhase((phase) => (phase === "exiting" ? "gridTweenReady" : phase));
  }, []);

  const notifyRevealConcealComplete = useCallback(() => {
    setChartPhase((phase) =>
      phase === "exitingReady" ? "gridTweenLoading" : phase
    );
  }, []);

  const notifyYDomainTweenComplete = useCallback(() => {
    setChartPhase((phase) => {
      if (phase === "gridTweenLoading") {
        return "loading";
      }

      if (phase === "gridTweenReady") {
        return "revealing";
      }

      return phase;
    });
  }, []);

  useEffect(() => {
    const timer =
      chartPhase === "revealing"
        ? window.setTimeout(
            () => {
              setChartPhase("ready");
              setIsLoaded(true);
            },
            Math.max(0, animationDuration)
          )
        : undefined;

    return () => {
      window.clearTimeout(timer);
    };
  }, [animationDuration, chartPhase]);

  return {
    chartPhase,
    concealEpoch,
    isLoaded,
    notifyLoadingPulseComplete,
    notifyRevealConcealComplete,
    notifyYDomainTweenComplete,
    plotData,
    revealEpoch,
  };
}

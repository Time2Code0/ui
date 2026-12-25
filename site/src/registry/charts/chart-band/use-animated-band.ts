"use client";

import type { ScaleTime } from "d3-scale";
import type { CurveFactory } from "d3-shape";
import type { ChartDatum } from "../chart-utils/chart-data";
import type { BandSegment } from "./band-geometry";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { animate, useReducedMotion } from "motion/react";

import { LINE_LOADING_PULSE_EASE } from "../chart-core/chart-phase";
import {
  bandDataSignature,
  computeBandSegments,
  flattenBandEdges,
  interpolateBandSegments,
  morphBandSegments,
} from "./band-geometry";

export interface UseAnimatedBandOptions {
  chartPhase: string;
  curve: CurveFactory;
  durationMs: number;
  enabled: boolean;
  innerWidth: number;
  lowerKey: string;
  renderData: ChartDatum[];
  upperKey: string;
  xAccessor: (datum: ChartDatum) => Date;
  xScale: ScaleTime<number, number>;
  yScale: (value: number) => number | undefined;
}

/** Band currently on screen. `polyline` frames render with `curveLinear`. */
export interface DisplayedBand {
  polyline: boolean;
  segments: BandSegment[];
}

type LatestBandInputs = Pick<
  UseAnimatedBandOptions,
  | "renderData"
  | "xAccessor"
  | "xScale"
  | "yScale"
  | "upperKey"
  | "lowerKey"
  | "curve"
>;

function segmentsFor(inputs: LatestBandInputs) {
  return computeBandSegments(
    inputs.renderData,
    inputs.xAccessor,
    inputs.xScale,
    inputs.yScale,
    inputs.upperKey,
    inputs.lowerKey
  );
}

/**
 * Band counterpart of `useAnimatedSeriesPath`: same trigger signatures,
 * duration (`yDomainTweenDuration`), easing and morph-vs-slide rule, so a
 * band tweens frame-for-frame with the `<Line>`s it is composed with.
 */
export function useAnimatedBand({
  renderData,
  xAccessor,
  xScale,
  yScale,
  upperKey,
  lowerKey,
  curve,
  chartPhase,
  durationMs,
  innerWidth,
  enabled,
}: UseAnimatedBandOptions) {
  const reducedMotion = useReducedMotion();
  const [animatedBand, setAnimatedBand] = useState<DisplayedBand | null>(null);
  const displayedRef = useRef<DisplayedBand | null>(null);
  const animatingRef = useRef(false);

  const xScaleDomain = useMemo(() => {
    const [start = new Date(0), end = new Date(0)] = xScale.domain();

    return [start, end] satisfies [Date, Date];
  }, [xScale]);

  const dataSignature = useMemo(
    () => bandDataSignature(renderData, xAccessor, upperKey, lowerKey),
    [renderData, xAccessor, upperKey, lowerKey]
  );

  const transitionSignature = `${innerWidth}|${xScaleDomain[0]?.getTime?.() ?? 0}|${xScaleDomain[1]?.getTime?.() ?? 0}|${dataSignature}`;

  const targetSegments = useMemo(
    () =>
      segmentsFor({
        curve,
        lowerKey,
        renderData,
        upperKey,
        xAccessor,
        xScale,
        yScale,
      }),
    [renderData, xAccessor, xScale, yScale, upperKey, lowerKey, curve]
  );

  const prevTransitionSignatureRef = useRef(transitionSignature);
  const prevDataSignatureRef = useRef(dataSignature);

  // WARNING: the y-domain tween rebuilds `yScale` every frame, so read these through the ref; as effect deps they would stop the band tween.
  const latestRef = useRef<LatestBandInputs>({
    curve,
    lowerKey,
    renderData,
    upperKey,
    xAccessor,
    xScale,
    yScale,
  });

  // WARNING: declare this before the tween effect, layout effects run in order and the tween reads the ref.
  useLayoutEffect(() => {
    latestRef.current = {
      curve,
      lowerKey,
      renderData,
      upperKey,
      xAccessor,
      xScale,
      yScale,
    };
  });

  const shouldAnimate =
    enabled &&
    reducedMotion !== true &&
    chartPhase === "ready" &&
    durationMs > 0 &&
    renderData.length > 0;

  if (!shouldAnimate && animatedBand !== null) {
    setAnimatedBand(null);
  }

  useLayoutEffect(() => {
    const computeLatestTarget = () => segmentsFor(latestRef.current);

    const dataChanged = prevDataSignatureRef.current !== dataSignature;
    prevDataSignatureRef.current = dataSignature;

    if (!shouldAnimate) {
      animatingRef.current = false;
      displayedRef.current = {
        polyline: false,
        segments: computeLatestTarget(),
      };
    }

    const transitionChanged =
      prevTransitionSignatureRef.current !== transitionSignature;

    prevTransitionSignatureRef.current = transitionSignature;

    const from = displayedRef.current ?? {
      polyline: false,
      segments: computeLatestTarget(),
    };

    const tween = () => {
      animatingRef.current = true;
      const morph = dataChanged || from.polyline;

      const fromPolylines = morph
        ? flattenBandEdges(
            from.segments,
            latestRef.current.curve,
            from.polyline
          )
        : null;

      const renderFrame = (progress: number) => {
        const currentTarget = computeLatestTarget();

        const next: DisplayedBand = fromPolylines
          ? {
              polyline: true,
              segments: morphBandSegments(
                fromPolylines,
                currentTarget,
                latestRef.current.curve,
                progress
              ),
            }
          : {
              polyline: false,
              segments: interpolateBandSegments(
                from.segments,
                currentTarget,
                progress
              ),
            };

        displayedRef.current = next;
        setAnimatedBand(next);
      };

      renderFrame(0);

      const control = animate(0, 1, {
        duration: durationMs / 1000,
        ease: [...LINE_LOADING_PULSE_EASE],
        onComplete: () => {
          animatingRef.current = false;
          displayedRef.current = {
            polyline: false,
            segments: computeLatestTarget(),
          };
          setAnimatedBand(null);
        },
        onUpdate: renderFrame,
      });

      return () => {
        control.stop();
        animatingRef.current = false;
      };
    };

    return shouldAnimate && transitionChanged && from.segments.length > 0
      ? tween()
      : undefined;
  }, [transitionSignature, dataSignature, shouldAnimate, durationMs]);

  // WARNING: declare this after the tween effect, which needs the previously displayed segments as its start.
  useEffect(() => {
    if (!animatingRef.current) {
      displayedRef.current = { polyline: false, segments: targetSegments };
    }
  }, [targetSegments]);

  return animatedBand ?? { polyline: false, segments: targetSegments };
}

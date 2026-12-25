"use client";

import type { ScaleTime } from "d3-scale";
import type { CurveFactory } from "d3-shape";
import type { SeriesPathPoint } from "../chart-series/series-path";
import type { ChartDatum } from "../chart-utils/chart-data";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { curveLinear } from "d3-shape";
import { animate, useReducedMotion } from "motion/react";

import { LINE_LOADING_PULSE_EASE } from "../chart-core/chart-phase";
import {
  computeSeriesPathPoints,
  flattenSeriesPath,
  interpolateSeriesPathPoints,
  morphSeriesPolylines,
  seriesDataSignature,
  seriesPathFromPoints,
  seriesPathTransitionSignature,
} from "../chart-series/series-path";

export interface UseAnimatedSeriesPathOptions {
  chartPhase: string;
  curve: CurveFactory;
  dataKey: string;
  durationMs: number;
  enabled: boolean;
  innerWidth: number;
  renderData: ChartDatum[];
  xAccessor: (datum: ChartDatum) => Date;
  xScale: ScaleTime<number, number>;
  yScale: (value: number) => number | undefined;
}

interface DisplayedSeriesPath {
  points: SeriesPathPoint[];
  polyline: boolean;
}

export function useAnimatedSeriesPath({
  renderData,
  xAccessor,
  xScale,
  yScale,
  dataKey,
  curve,
  chartPhase,
  durationMs,
  innerWidth,
  enabled,
}: UseAnimatedSeriesPathOptions) {
  const reducedMotion = useReducedMotion();

  const [animatedPath, setAnimatedPath] = useState<DisplayedSeriesPath | null>(
    null
  );

  const displayedRef = useRef<DisplayedSeriesPath | null>(null);
  const animatingRef = useRef(false);

  const xScaleDomain = useMemo(() => {
    const [start = new Date(0), end = new Date(0)] = xScale.domain();

    return [start, end] satisfies [Date, Date];
  }, [xScale]);

  const transitionSignature = useMemo(
    () =>
      seriesPathTransitionSignature({
        dataKey,
        innerWidth,
        renderData,
        xAccessor,
        xDomainMax: xScaleDomain[1]?.getTime?.() ?? 0,
        xDomainMin: xScaleDomain[0]?.getTime?.() ?? 0,
      }),
    [renderData, xAccessor, dataKey, innerWidth, xScaleDomain]
  );

  const targetPoints = useMemo(
    () =>
      computeSeriesPathPoints(renderData, xAccessor, xScale, yScale, dataKey),
    [renderData, xAccessor, xScale, yScale, dataKey]
  );

  const dataSignature = useMemo(
    () => seriesDataSignature(renderData, xAccessor, dataKey),
    [renderData, xAccessor, dataKey]
  );

  const prevTransitionSignatureRef = useRef(transitionSignature);
  const prevDataSignatureRef = useRef(dataSignature);

  // WARNING: the y-domain tween rebuilds `yScale` every frame, so read these through the ref; as effect deps they would stop the path tween.
  const latestRef = useRef({
    curve,
    dataKey,
    renderData,
    xAccessor,
    xScale,
    yScale,
  });

  // WARNING: declare this before the tween effect, layout effects run in order and the tween reads the ref.
  useLayoutEffect(() => {
    latestRef.current = {
      curve,
      dataKey,
      renderData,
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

  if (!shouldAnimate && animatedPath !== null) {
    setAnimatedPath(null);
  }

  // WARNING: must stay a layout effect, or the new shape flashes for a frame before the tween starts.
  useLayoutEffect(() => {
    const computeLatestTarget = () => {
      const latest = latestRef.current;

      return computeSeriesPathPoints(
        latest.renderData,
        latest.xAccessor,
        latest.xScale,
        latest.yScale,
        latest.dataKey
      );
    };

    const dataChanged = prevDataSignatureRef.current !== dataSignature;
    prevDataSignatureRef.current = dataSignature;

    if (!shouldAnimate) {
      animatingRef.current = false;
      displayedRef.current = { points: computeLatestTarget(), polyline: false };
    }

    const transitionChanged =
      prevTransitionSignatureRef.current !== transitionSignature;

    prevTransitionSignatureRef.current = transitionSignature;

    const from = displayedRef.current ?? {
      points: computeLatestTarget(),
      polyline: false,
    };

    const tween = () => {
      animatingRef.current = true;
      const morph = dataChanged || from.polyline;

      const fromPolyline = from.polyline
        ? from.points
        : flattenSeriesPath(from.points, latestRef.current.curve);

      const renderFrame = (progress: number) => {
        const currentTarget = computeLatestTarget();

        const next: DisplayedSeriesPath = morph
          ? {
              points: morphSeriesPolylines(
                fromPolyline,
                flattenSeriesPath(currentTarget, latestRef.current.curve),
                progress
              ),
              polyline: true,
            }
          : {
              points: interpolateSeriesPathPoints(
                from.points,
                currentTarget,
                progress
              ),
              polyline: false,
            };

        displayedRef.current = next;
        setAnimatedPath(next);
      };

      renderFrame(0);

      const control = animate(0, 1, {
        duration: durationMs / 1000,
        ease: [...LINE_LOADING_PULSE_EASE],
        onComplete: () => {
          animatingRef.current = false;
          displayedRef.current = {
            points: computeLatestTarget(),
            polyline: false,
          };
          setAnimatedPath(null);
        },
        onUpdate: renderFrame,
      });

      return () => {
        control.stop();
        animatingRef.current = false;
      };
    };

    return shouldAnimate && transitionChanged && from.points.length > 0
      ? tween()
      : undefined;
  }, [transitionSignature, dataSignature, shouldAnimate, durationMs]);

  // WARNING: declare this after the tween effect, which needs the previously displayed points as its start.
  useEffect(() => {
    if (!animatingRef.current) {
      displayedRef.current = { points: targetPoints, polyline: false };
    }
  }, [targetPoints]);

  const pathD = useMemo(
    () =>
      animatedPath
        ? seriesPathFromPoints(
            animatedPath.points,
            animatedPath.polyline ? curveLinear : curve
          )
        : seriesPathFromPoints(targetPoints, curve),
    [animatedPath, targetPoints, curve]
  );

  return {
    isPathAnimating: animatedPath !== null,
    pathD,
  };
}

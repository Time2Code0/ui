"use client";

import type { Transition } from "motion/react";
import type { ChartDatum } from "../chart-utils/chart-data";
import type { FadeEdges, FadeSides } from "../chart-utils/fade-edges";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  animate as animateValue,
  motion,
  useReducedMotion,
} from "motion/react";

import {
  chartCssVars,
  useChartStable,
  useYScale,
} from "../chart-core/chart-context";
import { LINE_LOADING_PULSE_EASE } from "../chart-core/chart-phase";
import { resolveFadeSides } from "../chart-utils/fade-edges";
import { isNumber } from "../chart-utils/type-guards";

export type TrendLineStrokeStyle = "solid" | "gradient" | "dashed";

export interface TrendLineProps {
  /** Fade in on reveal and tween on data change. @default true */
  animate?: boolean;
  /** Class on the wrapping `<g>` @default "chart-trend-line" */
  className?: string;
  /** Series key to fit (linear least-squares). */
  dataKey: string;
  /** Fade the line ends to transparent. @default false */
  fadeEdges?: FadeEdges;
  /** Fade zone as % of line length per faded end. @default 15 */
  fadeEdgesLength?: number;
  /** Gradient end color when `strokeStyle` is gradient. @default var(--color-chart-5) */
  gradientEnd?: string;
  /** Gradient start color when `strokeStyle` is gradient. @default stroke */
  gradientStart?: string;
  /** Line opacity. @default 1 */
  opacity?: number;
  /** Stroke color. @default var(--color-chart-1) */
  stroke?: string;
  /** Dash pattern when `strokeStyle` is `"dashed"`. @default "6,4" */
  strokeDasharray?: string;
  /** Solid, dashed, or path-aligned gradient stroke. @default "dashed" */
  strokeStyle?: TrendLineStrokeStyle;
  /** Stroke width. @default 2 */
  strokeWidth?: number;
  /** Y-scale group id. @default "left" */
  yAxisId?: string;
}

const ENTER_FADE_MS = 420;

function clampFadeLength(length: number) {
  return Math.min(50, Math.max(0, length));
}

function isVisiblePhase(phase: string) {
  return phase === "revealing" || phase === "ready" || phase === "exitingReady";
}

function resolveFadeTransition(
  skipMotion: boolean,
  enterTransition: Transition | undefined
) {
  if (skipMotion) {
    return { duration: 0 } satisfies Transition;
  }

  return (enterTransition ?? {
    duration: ENTER_FADE_MS / 1000,
    ease: "easeOut",
  }) satisfies Transition;
}

function segmentSignature(segment: TrendSegment | null) {
  return segment
    ? `${segment.x1}|${segment.y1}|${segment.x2}|${segment.y2}`
    : "";
}

function projectTrendSegment(
  segment: TrendSegment,
  mapAlong: (x: number) => number,
  valueScale: (value: number) => number | undefined,
  swapAxes: boolean
) {
  const along1 = mapAlong(segment.x1);
  const along2 = mapAlong(segment.x2);
  const value1 = valueScale(segment.y1) ?? 0;
  const value2 = valueScale(segment.y2) ?? 0;

  return swapAxes
    ? { x1: value1, x2: value2, y1: along1, y2: along2 }
    : { x1: along1, x2: along2, y1: value1, y2: value2 };
}

function lineGradientVector(pixels: TrendSegment) {
  return {
    gradientUnits: "userSpaceOnUse" as const,
    x1: pixels.x1,
    x2: pixels.x2,
    y1: pixels.y1,
    y2: pixels.y2,
  };
}

function TrendLineFadeMask({
  fadeLength,
  id,
  pad,
  pixels,
  sides,
}: {
  fadeLength: number;
  id: string;
  pad: number;
  pixels: TrendSegment;
  sides: FadeSides;
}) {
  const gradientId = `${id}-gradient`;
  const x = Math.min(pixels.x1, pixels.x2) - pad;
  const y = Math.min(pixels.y1, pixels.y2) - pad;
  const width = Math.abs(pixels.x2 - pixels.x1) + pad * 2;
  const height = Math.abs(pixels.y2 - pixels.y1) + pad * 2;

  return (
    <>
      <linearGradient id={gradientId} {...lineGradientVector(pixels)}>
        <stop
          offset="0%"
          stopColor="var(--color-white)"
          stopOpacity={sides.left ? 0 : 1}
        />
        <stop
          offset={`${sides.left ? fadeLength : 0}%`}
          stopColor="var(--color-white)"
          stopOpacity={1}
        />
        <stop
          offset={`${sides.right ? 100 - fadeLength : 100}%`}
          stopColor="var(--color-white)"
          stopOpacity={1}
        />
        <stop
          offset="100%"
          stopColor="var(--color-white)"
          stopOpacity={sides.right ? 0 : 1}
        />
      </linearGradient>
      <mask
        height={height}
        id={id}
        maskUnits="userSpaceOnUse"
        width={width}
        x={x}
        y={y}
      >
        <rect
          fill={`url(#${gradientId})`}
          height={height}
          width={width}
          x={x}
          y={y}
        />
      </mask>
    </>
  );
}

function interpolateTrendSegment(
  from: TrendSegment,
  to: TrendSegment,
  t: number
) {
  return {
    x1: from.x1 + (to.x1 - from.x1) * t,
    x2: from.x2 + (to.x2 - from.x2) * t,
    y1: from.y1 + (to.y1 - from.y1) * t,
    y2: from.y2 + (to.y2 - from.y2) * t,
  };
}

function useAnimatedTrendPixels({
  dataSignature,
  durationMs,
  enabled,
  targetPixels,
}: {
  dataSignature: string;
  durationMs: number;
  enabled: boolean;
  targetPixels: TrendSegment | null;
}) {
  const reducedMotion = useReducedMotion();
  const [animated, setAnimated] = useState<TrendSegment | null>(null);
  const displayedRef = useRef<TrendSegment | null>(targetPixels);
  const animatingRef = useRef(false);
  const prevSignatureRef = useRef(dataSignature);
  const latestTargetRef = useRef(targetPixels);
  // WARNING: declare this before the tween effect, layout effects run in order and the tween reads the ref.
  useLayoutEffect(() => {
    latestTargetRef.current = targetPixels;
  });

  const shouldAnimate = enabled && reducedMotion !== true && durationMs > 0;

  // WARNING: must stay a layout effect that restarts only for a new fit, or the line flashes and the tween stops.
  useLayoutEffect(() => {
    const dataChanged = prevSignatureRef.current !== dataSignature;
    prevSignatureRef.current = dataSignature;

    const from = displayedRef.current;
    const target = latestTargetRef.current;

    if (!(shouldAnimate && dataChanged && from && target)) {
      animatingRef.current = false;
      displayedRef.current = target;
      setAnimated(null);
    }

    const tween = (start: NonNullable<typeof from>) => {
      animatingRef.current = true;

      const renderFrame = (progress: number) => {
        const to = latestTargetRef.current;

        if (!to) {
          return;
        }

        const next = interpolateTrendSegment(start, to, progress);
        displayedRef.current = next;
        setAnimated(next);
      };

      renderFrame(0);

      const control = animateValue(0, 1, {
        duration: durationMs / 1000,
        ease: [...LINE_LOADING_PULSE_EASE],
        onComplete: () => {
          animatingRef.current = false;
          displayedRef.current = latestTargetRef.current;
          setAnimated(null);
        },
        onUpdate: renderFrame,
      });

      return () => {
        control.stop();
        animatingRef.current = false;
      };
    };

    return shouldAnimate && dataChanged && from && target
      ? tween(from)
      : undefined;
  }, [dataSignature, durationMs, shouldAnimate]);

  // WARNING: declare this after the tween effect, which needs the previous endpoints as its start.
  useEffect(() => {
    if (!animatingRef.current) {
      displayedRef.current = targetPixels;
    }
  }, [targetPixels]);

  return animated ?? targetPixels;
}

function computeLinearRegression(points: TrendPoint[]) {
  let n = 0;
  let sumX = 0;
  let sumY = 0;

  for (const { x, y } of points) {
    if (Number.isFinite(x) && Number.isFinite(y)) {
      n += 1;
      sumX += x;
      sumY += y;
    }
  }

  if (n < 2) {
    return null;
  }

  const meanX = sumX / n;
  const meanY = sumY / n;
  let covXY = 0;
  let varX = 0;

  for (const { x, y } of points) {
    if (Number.isFinite(x) && Number.isFinite(y)) {
      const dx = x - meanX;
      covXY += dx * (y - meanY);
      varX += dx * dx;
    }
  }

  if (varX === 0) {
    return null;
  }

  const slope = covXY / varX;

  return { intercept: meanY - slope * meanX, slope };
}

function computeTrendSegment(points: TrendPoint[]) {
  const fit = computeLinearRegression(points);

  if (!fit) {
    return null;
  }

  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;

  for (const { x, y } of points) {
    if (Number.isFinite(x) && Number.isFinite(y)) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
    }
  }

  return {
    x1: minX,
    x2: maxX,
    y1: fit.slope * minX + fit.intercept,
    y2: fit.slope * maxX + fit.intercept,
  };
}

interface TrendLineStrokeProps extends Pick<
  TrendLineProps,
  | "fadeEdges"
  | "fadeEdgesLength"
  | "gradientEnd"
  | "gradientStart"
  | "strokeDasharray"
  | "strokeStyle"
> {
  pixels: TrendSegment;
  stroke: string;
  strokeWidth: number;
}

function TrendLineStroke({
  fadeEdges = false,
  fadeEdgesLength = 15,
  gradientEnd = "var(--color-chart-5)",
  pixels,
  stroke,
  gradientStart = stroke,
  strokeDasharray = "6,4",
  strokeStyle = "dashed",
  strokeWidth,
}: TrendLineStrokeProps) {
  const uniqueId = useId().replaceAll(":", "");
  const gradientId = `chart-trend-line-gradient-${uniqueId}`;
  const maskId = `chart-trend-line-fade-${uniqueId}`;
  const fadeSides = resolveFadeSides(fadeEdges);
  const isGradient = strokeStyle === "gradient";

  return (
    <>
      {isGradient || fadeSides.any ? (
        <defs>
          {isGradient ? (
            <linearGradient id={gradientId} {...lineGradientVector(pixels)}>
              <stop offset="0%" stopColor={gradientStart} />
              <stop offset="100%" stopColor={gradientEnd} />
            </linearGradient>
          ) : null}
          {fadeSides.any ? (
            <TrendLineFadeMask
              fadeLength={clampFadeLength(fadeEdgesLength)}
              id={maskId}
              pad={strokeWidth + 2}
              pixels={pixels}
              sides={fadeSides}
            />
          ) : null}
        </defs>
      ) : null}
      <line
        fill="none"
        mask={fadeSides.any ? `url(#${maskId})` : undefined}
        stroke={isGradient ? `url(#${gradientId})` : stroke}
        strokeDasharray={strokeStyle === "dashed" ? strokeDasharray : undefined}
        strokeLinecap="round"
        strokeWidth={strokeWidth}
        x1={pixels.x1}
        x2={pixels.x2}
        y1={pixels.y1}
        y2={pixels.y2}
      />
    </>
  );
}

export function TrendLine({
  dataKey,
  stroke = chartCssVars.linePrimary,
  strokeWidth = 2,
  strokeStyle,
  strokeDasharray,
  gradientStart,
  gradientEnd,
  fadeEdges,
  fadeEdgesLength,
  opacity = 1,
  yAxisId,
  animate = true,
  className,
}: TrendLineProps) {
  const {
    data,
    xScale,
    xAccessor,
    barScale,
    barXAccessor,
    bandWidth = 0,
    orientation,
    chartPhase,
    enterTransition,
    isLoaded,
    yDomainTweenDuration,
  } = useChartStable();

  const valueScale = useYScale(yAxisId);

  const isBar = barScale !== undefined && barXAccessor !== undefined;
  const isHorizontal = isBar && orientation === "horizontal";

  const points = useMemo<TrendPoint[]>(
    () =>
      data.map((d, index) => {
        const value = d[dataKey];

        return {
          x: isBar ? index : xAccessor(d).getTime(),
          y: isNumber(value) ? value : Number.NaN,
        };
      }),
    [data, dataKey, isBar, xAccessor]
  );

  const segment = useMemo(() => computeTrendSegment(points), [points]);

  const targetPixels = useMemo<TrendSegment | null>(() => {
    if (!segment) {
      return null;
    }

    let mapAlong: (x: number) => number;

    if (isBar) {
      const bandCenter = (d: ChartDatum | undefined) =>
        (d ? (barScale(barXAccessor(d)) ?? 0) : 0) + bandWidth / 2;

      const firstCenter = bandCenter(data[0]);
      const lastCenter = bandCenter(data.at(-1));
      const span = Math.max(1, data.length - 1);
      mapAlong = (x) => firstCenter + ((lastCenter - firstCenter) * x) / span;
    } else {
      mapAlong = (x) => xScale(new Date(x)) ?? 0;
    }

    return projectTrendSegment(segment, mapAlong, valueScale, isHorizontal);
  }, [
    bandWidth,
    barScale,
    barXAccessor,
    data,
    isBar,
    isHorizontal,
    segment,
    valueScale,
    xScale,
  ]);

  const reducedMotion = useReducedMotion();

  const pixels = useAnimatedTrendPixels({
    dataSignature: segmentSignature(segment),
    durationMs: yDomainTweenDuration,
    enabled: animate && chartPhase === "ready",
    targetPixels,
  });

  if (!pixels) {
    return null;
  }

  const visible =
    isVisiblePhase(chartPhase) && (!isBar || isLoaded || !animate);

  const skipMotion = !animate || reducedMotion === true;
  const fadeTransition = resolveFadeTransition(skipMotion, enterTransition);

  return (
    <motion.g
      animate={{ opacity: visible ? opacity : 0 }}
      aria-hidden="true"
      className={className}
      data-slot="chart-trend-line"
      initial={skipMotion ? false : { opacity: 0 }}
      transition={fadeTransition}
    >
      <TrendLineStroke
        fadeEdges={fadeEdges}
        fadeEdgesLength={fadeEdgesLength}
        gradientEnd={gradientEnd}
        gradientStart={gradientStart}
        pixels={pixels}
        stroke={stroke}
        strokeDasharray={strokeDasharray}
        strokeStyle={strokeStyle}
        strokeWidth={strokeWidth}
      />
    </motion.g>
  );
}

TrendLine.displayName = "TrendLine";

export interface TrendPoint {
  x: number;
  y: number;
}

/** Fitted segment endpoints in data space (regression x units → value). */
export interface TrendSegment {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
}

"use client";

import { useEffect, useId } from "react";

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";

import {
  chartCssVars,
  useChartStable,
  useYScale,
} from "../chart-core/chart-context";
import {
  LINE_LOADING_LOOP_PAUSE_MS,
  LINE_LOADING_PULSE_CYCLE_S,
  LINE_LOADING_PULSE_EASE,
} from "../chart-core/chart-phase";
import { EdgeFadeMask } from "../chart-core/edge-fade-mask";
import {
  isLoadingChromePhase,
  isLoadingGridChromePhase,
} from "../chart-core/y-domain-utils";
import { isFunction } from "../chart-utils/type-guards";

const DEFAULT_SHIMMER_LENGTH_PX = 140;

const DEFAULT_SHIMMER_SPEED = 1;

const DEFAULT_SHIMMER_STROKE =
  "color-mix(in oklch, var(--color-foreground) 68%, transparent)";

export interface GridProps {
  /** Enable horizontal fade effect on grid rows (fades at left/right). @default true */
  fadeHorizontal?: boolean;
  /** Enable vertical fade effect on grid columns (fades at top/bottom). @default false */
  fadeVertical?: boolean;
  /** Omit the first and last horizontal grid lines. @default false */
  hideHorizontalEdgeLines?: boolean;
  /** Omit the first and last vertical grid lines. @default false */
  hideVerticalEdgeLines?: boolean;
  /** Stroke for highlighted rows. @default var(--color-foreground-muted) */
  highlightRowStroke?: string;
  /** Dash array for highlighted rows. @default "0" */
  highlightRowStrokeDasharray?: string;
  /** Stroke opacity for highlighted rows. @default 1 */
  highlightRowStrokeOpacity?: number;
  /** Stroke width for highlighted rows. @default 1 */
  highlightRowStrokeWidth?: number;
  /** Horizontal row values rendered with alternate styling (e.g. zero baseline). */
  highlightRowValues?: number[];
  /** Show horizontal grid lines. @default true */
  horizontal?: boolean;
  /** Grid stroke while loading chrome is active. Falls back to `stroke`. */
  loadingStroke?: string;
  /** Number of vertical grid lines. @default 10 */
  numTicksColumns?: number;
  /** Number of horizontal grid lines. @default 5 */
  numTicksRows?: number;
  /** Explicit tick values for horizontal grid lines. Overrides numTicksRows. */
  rowTickValues?: number[];
  /** Animate a shimmer band across horizontal grid lines. @default false */
  shimmer?: boolean;
  /** Shimmer band width in pixels. @default 140 */
  shimmerLength?: number;
  /** Shimmer speed multiplier (higher = faster). @default 1 */
  shimmerSpeed?: number;
  /**
   * Shimmer band stroke (color and opacity via color-mix or oklch alpha).
   * @default color-mix(in oklch, var(--color-foreground) 68%, transparent)
   */
  shimmerStroke?: string;
  /**
   * Match loop timing to the loading line pulse (cycle + inter-loop pause).
   * @default false
   */
  shimmerSync?: boolean;
  /** Grid line stroke color. @default color-mix(in oklab, var(--color-foreground) 10%, transparent) */
  stroke?: string;
  /** Grid line dash array. @default "4,4" */
  strokeDasharray?: string;
  /** Grid line stroke opacity. @default 1 */
  strokeOpacity?: number;
  /** Grid line stroke width. @default 1 */
  strokeWidth?: number;
  /** Show vertical grid lines. @default false */
  vertical?: boolean;
  /** Y-scale for horizontal grid lines. @default "left" */
  yAxisId?: string | number;
}

function gridLinePositions<T>(
  scale: (tick: T) => number | undefined,
  ticks: T[],
  defaultTicks: () => T[],
  hideEdgeLines: boolean
) {
  const visible =
    hideEdgeLines && ticks.length > 2 ? ticks.slice(1, -1) : ticks;

  return (visible.length > 0 ? visible : defaultTicks()).map(
    (tick) => scale(tick) ?? 0
  );
}

function GridLines({
  length,
  orientation,
  positions,
  ...lineProps
}: {
  length: number;
  orientation: "horizontal" | "vertical";
  positions: number[];
  stroke: string;
  strokeDasharray: string;
  strokeOpacity: number;
  strokeWidth: number;
}) {
  const horizontal = orientation === "horizontal";

  return (
    <g>
      {positions.map((position, index) => (
        <line
          key={index}
          shapeRendering="crispEdges"
          x1={horizontal ? 0 : position}
          x2={horizontal ? length : position}
          y1={horizontal ? position : 0}
          y2={horizontal ? position : length}
          {...lineProps}
        />
      ))}
    </g>
  );
}

function useGridShimmer({
  innerWidth,
  shimmerLength,
  shimmerSpeed,
  shimmerSync,
}: UseGridShimmerOptions) {
  const progress = useMotionValue(0);
  const reducedMotion = useReducedMotion();

  const shimmerCycleS =
    LINE_LOADING_PULSE_CYCLE_S / Math.max(shimmerSpeed, 0.1);

  const shimmerEnabled = reducedMotion !== true && innerWidth > 0;

  useEffect(() => {
    let cancelled = false;
    let timeoutId: number | undefined;
    let controls: ReturnType<typeof animate> | undefined;

    const runSyncedCycle = () => {
      if (cancelled) {
        return;
      }

      progress.set(0);
      controls = animate(progress, 1, {
        duration: shimmerCycleS,
        ease: [...LINE_LOADING_PULSE_EASE],
        onComplete: () => {
          if (cancelled) {
            return;
          }

          timeoutId = window.setTimeout(
            runSyncedCycle,
            LINE_LOADING_LOOP_PAUSE_MS
          );
        },
      });
    };

    if (shimmerEnabled && shimmerSync) {
      runSyncedCycle();
    } else if (shimmerEnabled) {
      progress.set(0);
      controls = animate(progress, 1, {
        duration: shimmerCycleS,
        ease: [...LINE_LOADING_PULSE_EASE],
        repeat: Number.POSITIVE_INFINITY,
      });
    }

    return () => {
      cancelled = true;
      controls?.stop();
      window.clearTimeout(timeoutId);
    };
  }, [progress, shimmerCycleS, shimmerEnabled, shimmerSync]);

  const shimmerX = useTransform(
    progress,
    (value) => -shimmerLength + value * (innerWidth + shimmerLength * 2)
  );

  const shimmerTransform = useTransform(shimmerX, (x) => `translate(${x}, 0)`);

  return { shimmerEnabled, shimmerTransform };
}

function GridShimmer({
  positions,
  shimmerLength = DEFAULT_SHIMMER_LENGTH_PX,
  shimmerSpeed = DEFAULT_SHIMMER_SPEED,
  shimmerStroke = DEFAULT_SHIMMER_STROKE,
  shimmerSync = false,
  strokeDasharray,
  strokeWidth,
}: Pick<
  GridProps,
  "shimmerLength" | "shimmerSpeed" | "shimmerStroke" | "shimmerSync"
> & {
  positions: number[];
  strokeDasharray: string;
  strokeWidth: number;
}) {
  const { innerWidth } = useChartStable();
  const gradientId = `grid-shimmer-${useId()}`;

  const { shimmerEnabled, shimmerTransform } = useGridShimmer({
    innerWidth,
    shimmerLength,
    shimmerSpeed,
    shimmerSync,
  });

  if (!shimmerEnabled) {
    return null;
  }

  return (
    <>
      <defs>
        <motion.linearGradient
          gradientTransform={shimmerTransform}
          gradientUnits="userSpaceOnUse"
          id={gradientId}
          x1={0}
          x2={shimmerLength}
          y1={0}
          y2={0}
        >
          <stop offset="0%" stopColor={shimmerStroke} stopOpacity={0} />
          <stop offset="35%" stopColor={shimmerStroke} stopOpacity={0.45} />
          <stop offset="50%" stopColor={shimmerStroke} stopOpacity={1} />
          <stop offset="65%" stopColor={shimmerStroke} stopOpacity={0.45} />
          <stop offset="100%" stopColor={shimmerStroke} stopOpacity={0} />
        </motion.linearGradient>
      </defs>
      <GridLines
        length={innerWidth}
        orientation="horizontal"
        positions={positions}
        stroke={`url(#${gradientId})`}
        strokeDasharray={strokeDasharray}
        strokeOpacity={1}
        strokeWidth={strokeWidth}
      />
    </>
  );
}

function GridHighlightRows({
  highlightRowStroke = chartCssVars.foregroundMuted,
  highlightRowStrokeDasharray = "0",
  highlightRowStrokeOpacity = 1,
  highlightRowStrokeWidth = 1,
  values,
  yAxisId,
}: Pick<
  GridProps,
  | "highlightRowStroke"
  | "highlightRowStrokeDasharray"
  | "highlightRowStrokeOpacity"
  | "highlightRowStrokeWidth"
  | "yAxisId"
> & { values: number[] }) {
  const { innerWidth } = useChartStable();
  const yScale = useYScale(yAxisId);

  return (
    <g data-slot="chart-grid-highlight-rows">
      {values.map((value) => {
        const y = yScale(value);

        if (y === undefined || !Number.isFinite(y)) {
          return null;
        }

        return (
          <line
            key={value}
            stroke={highlightRowStroke}
            strokeDasharray={highlightRowStrokeDasharray}
            strokeOpacity={highlightRowStrokeOpacity}
            strokeWidth={highlightRowStrokeWidth}
            x1={0}
            x2={innerWidth}
            y1={y}
            y2={y}
          />
        );
      })}
    </g>
  );
}

function GridRows({
  fadeHorizontal = true,
  hideHorizontalEdgeLines = false,
  highlightRowValues,
  loadingStroke,
  numTicksRows = 5,
  rowTickValues,
  shimmer = false,
  stroke = chartCssVars.grid,
  strokeDasharray = "4,4",
  strokeOpacity = 1,
  strokeWidth = 1,
  yAxisId,
  ...props
}: Omit<GridProps, "horizontal" | "vertical">) {
  const { chartPhase, innerHeight, innerWidth } = useChartStable();
  const yScale = useYScale(yAxisId);
  const maskId = `grid-rows-fade-${useId()}`;

  const positions = gridLinePositions(
    yScale,
    rowTickValues ?? yScale.ticks(numTicksRows),
    () => yScale.ticks(numTicksRows),
    hideHorizontalEdgeLines
  );

  const loadingChromeStroke = isLoadingGridChromePhase(chartPhase)
    ? loadingStroke
    : undefined;

  return (
    <>
      {fadeHorizontal ? (
        <defs>
          <EdgeFadeMask
            axis="x"
            height={innerHeight}
            id={maskId}
            width={innerWidth}
          />
        </defs>
      ) : null}
      <g mask={fadeHorizontal ? `url(#${maskId})` : undefined}>
        <GridLines
          length={innerWidth}
          orientation="horizontal"
          positions={positions}
          stroke={loadingChromeStroke ?? stroke}
          strokeDasharray={strokeDasharray}
          strokeOpacity={strokeOpacity}
          strokeWidth={strokeWidth}
        />
        {shimmer && isLoadingChromePhase(chartPhase) ? (
          <GridShimmer
            positions={positions}
            shimmerLength={props.shimmerLength}
            shimmerSpeed={props.shimmerSpeed}
            shimmerStroke={props.shimmerStroke}
            shimmerSync={props.shimmerSync}
            strokeDasharray={strokeDasharray}
            strokeWidth={strokeWidth}
          />
        ) : null}
      </g>
      {highlightRowValues && highlightRowValues.length > 0 ? (
        <GridHighlightRows
          highlightRowStroke={props.highlightRowStroke}
          highlightRowStrokeDasharray={props.highlightRowStrokeDasharray}
          highlightRowStrokeOpacity={props.highlightRowStrokeOpacity}
          highlightRowStrokeWidth={props.highlightRowStrokeWidth}
          values={highlightRowValues}
          yAxisId={yAxisId}
        />
      ) : null}
    </>
  );
}

function GridColumns({
  fadeVertical = false,
  hideVerticalEdgeLines = false,
  numTicksColumns = 10,
  stroke = chartCssVars.grid,
  strokeDasharray = "4,4",
  strokeOpacity = 1,
  strokeWidth = 1,
  yAxisId,
}: Omit<GridProps, "horizontal" | "vertical">) {
  const { barScale, innerHeight, innerWidth, orientation, xScale } =
    useChartStable();

  const yScale = useYScale(yAxisId);
  const maskId = `grid-cols-fade-${useId()}`;

  const isHorizontalBarChart =
    orientation === "horizontal" && barScale !== undefined;

  const scale = isHorizontalBarChart ? yScale : xScale;

  if (!isFunction(scale)) {
    return null;
  }

  const positions = gridLinePositions<number | Date>(
    scale,
    scale.ticks(numTicksColumns),
    () => scale.ticks(numTicksColumns),
    hideVerticalEdgeLines
  );

  return (
    <>
      {fadeVertical ? (
        <defs>
          <EdgeFadeMask
            axis="y"
            height={innerHeight}
            id={maskId}
            width={innerWidth}
          />
        </defs>
      ) : null}
      <g mask={fadeVertical ? `url(#${maskId})` : undefined}>
        <GridLines
          length={innerHeight}
          orientation="vertical"
          positions={positions}
          stroke={stroke}
          strokeDasharray={strokeDasharray}
          strokeOpacity={strokeOpacity}
          strokeWidth={strokeWidth}
        />
      </g>
    </>
  );
}

export function Grid({
  horizontal = true,
  vertical = false,
  ...props
}: GridProps) {
  return (
    <g data-slot="chart-grid">
      {horizontal ? <GridRows {...props} /> : null}
      {vertical ? <GridColumns {...props} /> : null}
    </g>
  );
}

Grid.displayName = "Grid";

interface UseGridShimmerOptions {
  innerWidth: number;
  shimmerLength: number;
  shimmerSpeed: number;
  shimmerSync: boolean;
}

"use client";

import type { Transition } from "motion/react";
import type { ReactElement, ReactNode } from "react";
import type {
  LineConfig,
  Margin,
  TooltipData,
} from "../chart-core/chart-context";
import type { ChartPhase, ChartStatus } from "../chart-core/chart-phase";
import type { ChartDatum } from "../chart-utils/chart-data";
import type { BarProps } from "./bar";

import { memo, useCallback, useEffect, useMemo, useRef } from "react";

import { cn } from "cn";
import { scaleBand, scaleLinear, scaleTime } from "d3-scale";

import { ChartProvider } from "../chart-core/chart-context";
import {
  DEFAULT_CHART_LIFECYCLE,
  resolveRestingChartPhase,
} from "../chart-core/chart-phase";
import { extractReferenceAreaConfigs } from "../chart-core/reference-area-config";
import { useScheduledTooltip } from "../chart-core/use-scheduled-tooltip";
import {
  buildYScalesForLines,
  getPrimaryYScale,
  normalizeYAxisId,
  wrapSingleYScale,
} from "../chart-core/y-axis-scales";
import {
  collectBarValueExtents,
  resolveBarValueDomain,
} from "../chart-core/y-domain-utils";
import { BarLoadingSkeleton } from "../chart-loading/loading-sweep";
import { DEFAULT_ANIMATION_EASING } from "../chart-utils/animation";
import {
  forEachChartChild,
  getChartChildName,
  hasComponentMarker,
  partitionChartChildren,
  resolveChartChildElement,
} from "../chart-utils/chart-children";
import { toChartData } from "../chart-utils/chart-data";
import { shortDateFmt } from "../chart-utils/formatters";
import { localPoint } from "../chart-utils/local-point";
import { ParentSize } from "../chart-utils/parent-size";
import { isObject, isString } from "../chart-utils/type-guards";
import { useRevealReplay } from "../chart-utils/use-reveal-replay";
import { computeStackOffsets } from "../series-bar-layout/series-bar-layout";
import {
  horizontalTooltipPositions,
  verticalTooltipPositions,
} from "./bar-tooltip-positions";

const FALLBACK_LOADING_BARS = 12;

export type BarOrientation = "vertical" | "horizontal";

export interface BarChartProps {
  /** Animation duration in milliseconds. @default 1100 */
  animationDuration?: number;
  /** CSS easing for bar grow transitions. */
  animationEasing?: string;
  /** Aspect ratio as "width / height". @default "2 / 1" */
  aspectRatio?: string;
  /** Gap between bar groups as a fraction of band width (0-1). @default 0.2 */
  barGap?: number;
  /** Fixed bar width in pixels. If not set, bars auto-size to fill the band. */
  barWidth?: number;
  /** Child components (Bar, Grid, ChartTooltip, etc.). Optional — omit for a
   * pure `status="loading"` skeleton. */
  children?: ReactNode;
  /** Additional class name for the container */
  className?: string;
  /** Data array - each item should have an x-axis key and numeric values */
  data: readonly object[];
  /** Motion enter transition (spring or cubic-bezier tween). */
  enterTransition?: Transition;
  /** Fill color for the loading skeleton. Defaults to the first `<Bar>`'s
   * `stroke`, falling back to `var(--color-foreground)`. */
  loadingFill?: string;
  /** Chart margins @default { top: 40, right: 40, bottom: 40, left: 40 } */
  margin?: Partial<Margin>;
  /** Reports reveal lifecycle for OG screenshots and loading orchestration. */
  onPhaseChange?: (phase: ChartPhase) => void;
  /** Bar chart orientation. @default "vertical" */
  orientation?: BarOrientation;
  revealSignature?: string;
  /** When set, tooltip Y positions snap to the top square center (shape variant). */
  squareSnap?: { squareGap: number; groupGap?: number; fit?: boolean };
  /** Whether to stack bars instead of grouping them. @default false */
  stacked?: boolean;
  /** Gap between stacked bar segments in pixels. @default 0 */
  stackGap?: number;
  /** Fetch / display status. When `"loading"`, a shimmer skeleton replaces the
   * bars (no chart data required). @default "ready" */
  status?: ChartStatus;
  /** Key in data for the categorical axis. @default "name" */
  xDataKey?: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const DEFAULT_MARGIN: Margin = { bottom: 40, left: 40, right: 40, top: 40 };

function extractBarConfigs(children: ReactNode) {
  const configs: LineConfig[] = [];

  forEachChartChild<Partial<BarProps>>(children, (child) => {
    if (hasComponentMarker(child.type, "__isBarDepthLayer")) {
      return;
    }

    const componentName = getChartChildName(child);

    if (componentName === "TrendLine") {
      return;
    }

    const { props } = child;

    const isBarComponent =
      componentName === "Bar" ||
      componentName === "BarSquares" ||
      isString(props.dataKey);

    if (isBarComponent && props.dataKey !== undefined && props.dataKey !== "") {
      const dotColor = props.stroke ?? props.fill ?? "var(--color-chart-1)";
      configs.push({
        dataKey: props.dataKey,
        stroke: dotColor,
        strokeWidth: 0,
        yAxisId: props.yAxisId,
      });
    }
  });

  return configs;
}

interface ChartInnerProps {
  animationDuration: number;
  animationEasing: string;
  barGap: number;
  barWidthProp?: number;
  children: ReactNode;
  containerRef: React.RefObject<HTMLDivElement | null>;
  data: ChartDatum[];
  enterTransition?: Transition;
  height: number;
  loadingFill?: string;
  margin: Margin;
  onPhaseChange?: (phase: ChartPhase) => void;
  orientation: BarOrientation;
  revealSignature?: string;
  squareSnap?: { squareGap: number; groupGap?: number; fit?: boolean };
  stacked: boolean;
  stackGap: number;
  status: ChartStatus;
  width: number;
  xDataKey: string;
}

function ChartInner(props: ChartInnerProps) {
  const { width, height } = props;

  if (width < 10 || height < 10) {
    return null;
  }

  return <ChartCore {...props} />;
}

function isTrendLine(child: ReactElement) {
  return getChartChildName(resolveChartChildElement(child)) === "TrendLine";
}

const ChartCore = memo(
  ({
    width,
    height,
    data,
    xDataKey,
    margin,
    animationDuration,
    animationEasing,
    enterTransition,
    revealSignature = "",
    barGap,
    barWidthProp,
    orientation,
    stacked,
    stackGap,
    squareSnap,
    children,
    containerRef,
    onPhaseChange,
    status,
    loadingFill,
  }: ChartInnerProps) => {
    const { tooltipData, setTooltipData, scheduleTooltip, clearTooltip } =
      useScheduledTooltip<TooltipData>();

    const { isLoaded, revealEpoch } = useRevealReplay({
      delayMs:
        animationDuration + (data.length > 1 ? animationDuration * 0.4 : 0),
      hold: status === "loading",
      replayKey: [animationDuration, revealSignature, status],
    });

    const hoveredBarIndex = tooltipData?.index ?? null;

    const isHorizontal = orientation === "horizontal";

    const lines = useMemo(() => extractBarConfigs(children), [children]);

    const effectiveLoadingFill =
      loadingFill ?? lines[0]?.stroke ?? "var(--color-foreground)";

    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const categoryAccessor = useCallback(
      (d: ChartDatum) => {
        const value = d[xDataKey];

        if (value instanceof Date) {
          return shortDateFmt.format(value);
        }

        return isObject(value) ? "" : String(value ?? "");
      },
      [xDataKey]
    );

    const xAccessorDate = useCallback(
      (d: ChartDatum) => {
        const value = d[xDataKey];

        if (value instanceof Date) {
          return value;
        }

        return new Date();
      },
      [xDataKey]
    );

    const categoryScale = useMemo(() => {
      const domain = data.map((d) => categoryAccessor(d));

      const range: [number, number] = isHorizontal
        ? [0, innerHeight]
        : [0, innerWidth];

      return scaleBand().domain(domain).range(range).padding(barGap);
    }, [innerWidth, innerHeight, data, categoryAccessor, barGap, isHorizontal]);

    const bandWidth = barWidthProp ?? categoryScale.bandwidth();

    const valueExtents = useMemo(
      () =>
        collectBarValueExtents(
          data,
          lines.map((line) => line.dataKey),
          stacked
        ),
      [data, lines, stacked]
    );

    const valueScale = useMemo(() => {
      const range = isHorizontal ? [0, innerWidth] : [innerHeight, 0];

      return scaleLinear()
        .domain(resolveBarValueDomain(valueExtents))
        .nice()
        .range(range);
    }, [innerWidth, innerHeight, valueExtents, isHorizontal]);

    const yScales = useMemo(() => {
      if (isHorizontal) {
        return wrapSingleYScale(valueScale);
      }

      return buildYScalesForLines({
        data,
        innerHeight,
        lines,
        resolveDomain: (dataKeys) =>
          resolveBarValueDomain(
            collectBarValueExtents(data, dataKeys, stacked)
          ),
      });
    }, [data, innerHeight, isHorizontal, lines, stacked, valueScale]);

    const primaryYScale = getPrimaryYScale(yScales, valueScale);

    const stackOffsets = useMemo(
      () =>
        stacked
          ? computeStackOffsets(
              data,
              lines.map((line) => line.dataKey)
            )
          : undefined,
      [data, lines, stacked]
    );

    const columnWidth = useMemo(() => {
      if (data.length < 1) {
        return 0;
      }

      return isHorizontal
        ? innerHeight / data.length
        : innerWidth / data.length;
    }, [innerWidth, innerHeight, data.length, isHorizontal]);

    const dateLabels = useMemo(
      () => data.map((d) => categoryAccessor(d)),
      [data, categoryAccessor]
    );

    // WARNING: bars have no dates. One day per row keeps `xScale` usable for children that expect the time scale of the other charts.
    const placeholderTimeScale = useMemo(
      () =>
        scaleTime()
          .domain([new Date(0), new Date(data.length * DAY_MS)])
          .range([0, innerWidth]),
      [innerWidth, data.length]
    );

    useEffect(() => {
      onPhaseChange?.(isLoaded ? "ready" : "revealing");
    }, [isLoaded, onPhaseChange]);

    const handleMouseMove = useCallback(
      (event: React.MouseEvent<SVGGElement>) => {
        const point = localPoint(event);

        if (!point) {
          return;
        }

        const pos = isHorizontal ? point.y - margin.top : point.x - margin.left;

        const bandIndex = Math.floor(pos / columnWidth);
        const clampedIndex = Math.max(0, Math.min(data.length - 1, bandIndex));
        const d = data[clampedIndex];

        if (!d) {
          return;
        }

        const barPos = categoryScale(categoryAccessor(d)) ?? 0;

        const hover = {
          bandPos: barPos,
          bandWidth,
          datum: d,
          lines,
          scaleFor: (line: LineConfig) =>
            yScales[normalizeYAxisId(line.yAxisId)] ??
            (isHorizontal ? valueScale : primaryYScale),
          stacked,
        };

        const { xPositions, yPositions } = isHorizontal
          ? horizontalTooltipPositions(hover)
          : verticalTooltipPositions({
              ...hover,
              plotHeight: innerHeight,
              squareSnap,
              stackGap,
            });

        const tooltipX = isHorizontal
          ? Math.max(...Object.values(xPositions), valueScale(0) ?? 0)
          : barPos + bandWidth / 2;

        scheduleTooltip({
          index: clampedIndex,
          point: d,
          x: tooltipX,
          xPositions:
            Object.keys(xPositions).length > 0 ? xPositions : undefined,
          yPositions,
        });
      },
      [
        categoryScale,
        valueScale,
        data,
        lines,
        margin.left,
        margin.top,
        categoryAccessor,
        columnWidth,
        bandWidth,
        isHorizontal,
        stacked,
        stackGap,
        scheduleTooltip,
        yScales,
        primaryYScale,
        squareSnap,
        innerHeight,
      ]
    );

    const handleMouseLeave = useCallback(() => {
      clearTooltip();
    }, [clearTooltip]);

    const canInteract = isLoaded;

    const layers = useMemo(() => partitionChartChildren(children), [children]);

    const bars = layers.series.filter((child) => !isTrendLine(child));
    const trendLines = layers.series.filter(isTrendLine);

    const referenceAreas = useMemo(
      () => extractReferenceAreaConfigs(children),
      [children]
    );

    const chartPhase: ChartPhase = resolveRestingChartPhase(status);

    const contextValue = {
      ...DEFAULT_CHART_LIFECYCLE,
      animationDuration,
      animationEasing,
      bandWidth,
      barScale: categoryScale,
      barXAccessor: categoryAccessor,
      chartPhase,
      chartStatus: status,
      columnWidth,
      containerRef,
      data,
      dateLabels,
      enterTransition,
      height,
      hoveredBarIndex,
      innerHeight,
      innerWidth,
      isLoaded,
      lines,
      margin,
      orientation,
      referenceAreas,
      renderData: data,
      revealEpoch,
      setTooltipData,
      squareSnap,
      stacked,
      stackOffsets,
      tooltipData,
      width,
      xAccessor: xAccessorDate,
      xScale: placeholderTimeScale,
      yScale: isHorizontal ? valueScale : primaryYScale,
      yScales,
    };

    return (
      <ChartProvider value={contextValue}>
        <svg
          aria-hidden="true"
          className="overflow-visible"
          height={height}
          width={width}
        >
          {layers.defs.length > 0 && <defs>{layers.defs}</defs>}

          <rect fill="transparent" height={height} width={width} x={0} y={0} />

          <g
            onMouseLeave={canInteract ? handleMouseLeave : undefined}
            onMouseMove={canInteract ? handleMouseMove : undefined}
            className={cn(canInteract ? "cursor-crosshair" : "cursor-default")}
            transform={`translate(${margin.left},${margin.top})`}
          >
            <rect
              fill="transparent"
              height={innerHeight}
              width={innerWidth}
              x={0}
              y={0}
            />

            {layers.clipExcluded}
            {layers.underlay}
            {status === "loading" ? (
              <BarLoadingSkeleton
                barCount={data.length || FALLBACK_LOADING_BARS}
                fill={effectiveLoadingFill}
                innerHeight={innerHeight}
                innerWidth={innerWidth}
              />
            ) : (
              <>
                {bars}
                {trendLines}
              </>
            )}

            {layers.postOverlay}
          </g>
        </svg>
      </ChartProvider>
    );
  }
);

ChartCore.displayName = "ChartCore";

export function BarChart({
  data,
  xDataKey = "name",
  margin: marginProp,
  animationDuration = 1100,
  animationEasing = DEFAULT_ANIMATION_EASING,
  enterTransition,
  revealSignature,
  aspectRatio = "2 / 1",
  className = "",
  barGap = 0.2,
  barWidth,
  orientation = "vertical",
  stacked = false,
  stackGap = 0,
  squareSnap,
  children,
  onPhaseChange,
  status = "ready",
  loadingFill,
}: BarChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const margin = { ...DEFAULT_MARGIN, ...marginProp };

  const aspectRatioStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-aspect-ratio": aspectRatio,
  };

  return (
    <div
      className={cn(
        "relative aspect-(--chart-aspect-ratio) w-full overflow-visible",
        className
      )}
      ref={containerRef}
      style={aspectRatioStyle}
    >
      <ParentSize debounceTime={10}>
        {({ width, height }) => (
          <ChartInner
            animationDuration={animationDuration}
            animationEasing={animationEasing}
            barGap={barGap}
            barWidthProp={barWidth}
            containerRef={containerRef}
            data={toChartData(data)}
            enterTransition={enterTransition}
            height={height}
            loadingFill={loadingFill}
            margin={margin}
            onPhaseChange={onPhaseChange}
            orientation={orientation}
            revealSignature={revealSignature}
            squareSnap={squareSnap}
            stacked={stacked}
            stackGap={stackGap}
            status={status}
            width={width}
            xDataKey={xDataKey}
          >
            {children}
          </ChartInner>
        )}
      </ParentSize>
    </div>
  );
}

BarChart.displayName = "BarChart";

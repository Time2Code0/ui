"use client";

import type { ChartDatum } from "../chart-utils/chart-data";

import { memo, useMemo } from "react";
import { createPortal } from "react-dom";

import { cn } from "cn";

import {
  useChart,
  useChartPortalContainer,
  useChartStable,
} from "../chart-core/chart-context";
import {
  DEFAULT_Y_DOMAIN_TWEEN_MS,
  LINE_LOADING_PULSE_EASE,
} from "../chart-core/chart-phase";
import { shortDateFmt } from "../chart-utils/formatters";
import { isNumber } from "../chart-utils/type-guards";

const X_AXIS_POSITION_TWEEN_MS = DEFAULT_Y_DOMAIN_TWEEN_MS;

export interface XAxisProps {
  /** Optional labels aligned with data rows for the displayed ticks. */
  labels?: string[];
  /** Number of ticks to show (including first and last). @default 5 */
  numTicks?: ChartLabelCount;
  /** Width of the date ticker box for fade calculation. @default 50 */
  tickerHalfWidth?: number;
  /**
   * `"data"` — tick labels snap to data rows so crosshair and tooltip stay aligned (default).
   * `"domain"` — evenly spaced ticks across the time domain (may not align with hover).
   * @default "data"
   */
  tickMode?: "domain" | "data";
}

interface AxisTick {
  date: Date;
  label: string;
  x: number;
}

interface XAxisLabelProps {
  animatePosition: boolean;
  crosshairX: number | null;
  hoveredLabel: string | null;
  isHovering: boolean;
  label: string;
  tickerHalfWidth: number;
  x: number;
}

function XAxisLabel({
  label,
  x,
  crosshairX,
  hoveredLabel,
  isHovering,
  tickerHalfWidth,
  animatePosition,
}: XAxisLabelProps) {
  const fadeBuffer = 20;
  const fadeRadius = tickerHalfWidth + fadeBuffer;

  let opacity = 1;

  if (isHovering && crosshairX !== null) {
    const distance = Math.abs(x - crosshairX);

    if (distance < tickerHalfWidth) {
      opacity = 0;
    } else if (
      hoveredLabel !== null &&
      hoveredLabel !== "" &&
      label === hoveredLabel
    ) {
      opacity = 0;
    } else if (distance < fadeRadius) {
      opacity = (distance - tickerHalfWidth) / fadeBuffer;
    }
  }

  const positionStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-left": `${x}px`,
    "--chart-tween-duration": `${X_AXIS_POSITION_TWEEN_MS}ms`,
    "--chart-tween-ease": `cubic-bezier(${LINE_LOADING_PULSE_EASE.join(", ")})`,
    "--chart-tween-property": "left",
  };

  const opacityStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = { "--chart-opacity": opacity };

  return (
    <div
      className={cn(
        "absolute bottom-3 left-(--chart-left) flex w-0 justify-center",
        animatePosition &&
          "transition-(--chart-tween-property) duration-(--chart-tween-duration) ease-(--chart-tween-ease)"
      )}
      style={positionStyle}
    >
      <span
        className={cn(
          // oxlint-disable-next-line shadcn/no-arbitrary-values -- the CSS keyword, Tailwind's own curve is a different one
          "text-xs whitespace-nowrap text-foreground-muted opacity-(--chart-opacity) transition-opacity duration-400 ease-[ease-in-out]"
        )}
        style={opacityStyle}
      >
        {label}
      </span>
    </div>
  );
}

const MAX_GAP_LAYOUTS = 400;

function binomial(n: number, k: number) {
  if (k < 0 || k > n) {
    return 0;
  }

  let result = 1;

  for (let i = 0; i < k; i += 1) {
    result = (result * (n - i)) / (i + 1);
  }

  return result;
}

function composePositiveSum(sum: number, parts: number): number[][] {
  if (parts === 1) {
    return sum >= 1 ? [[sum]] : [];
  }

  const layouts: number[][] = [];

  for (let gap = 1; gap <= sum - (parts - 1); gap += 1) {
    for (const tail of composePositiveSum(sum - gap, parts - 1)) {
      layouts.push([gap, ...tail]);
    }
  }

  return layouts;
}

function gapsToIndices(gaps: number[]) {
  const indices = [0];
  let position = 0;

  for (const gap of gaps) {
    position += gap;
    indices.push(position);
  }

  return indices;
}

function indicesForTickCount(length: number, tickCount: number) {
  const span = length - 1;

  if (span <= 0) {
    return [0];
  }

  const rawIndices = Array.from({ length: tickCount }, (_, index) =>
    Math.round((index / (tickCount - 1)) * span)
  );

  const indices = [...new Set(rawIndices)].toSorted((a, b) => a - b);

  if (indices[0] !== 0) {
    indices.unshift(0);
  }

  if (indices.at(-1) !== span) {
    indices.push(span);
  }

  return [...new Set(indices)].toSorted((a, b) => a - b);
}

function allIndexLayouts(length: number, tickCount: number) {
  const span = length - 1;

  if (span <= 0) {
    return [[0]];
  }

  const gapCount = tickCount - 1;

  if (gapCount <= 0) {
    return [[0]];
  }

  const layoutCount = binomial(span - 1, gapCount - 1);

  if (layoutCount > MAX_GAP_LAYOUTS) {
    return [indicesForTickCount(length, tickCount)];
  }

  return composePositiveSum(span, gapCount).map(gapsToIndices);
}

function dedupeIndicesByLabel(
  indices: number[],
  data: ChartDatum[],
  dateLabels: string[],
  xAccessor: (d: ChartDatum) => Date
) {
  const seenLabels = new Set<string>();
  const deduped: number[] = [];

  for (const index of indices) {
    const point = data[index];

    if (!point) {
      continue;
    }

    const label = dateLabels[index] ?? shortDateFmt.format(xAccessor(point));

    if (seenLabels.has(label)) {
      continue;
    }

    seenLabels.add(label);
    deduped.push(index);
  }

  return deduped;
}

interface TickLayoutScore {
  countDistance: number;
  edgePreference: number;
  score: number;
  symmetryPenalty: number;
}

function indexGaps(indices: number[]) {
  const gaps: number[] = [];

  for (let i = 1; i < indices.length; i += 1) {
    const current = indices[i];
    const previous = indices[i - 1];

    if (current === undefined || previous === undefined) {
      continue;
    }

    gaps.push(current - previous);
  }

  return gaps;
}

function smallestGapEdgePreference(indices: number[]) {
  const gaps = indexGaps(indices);
  const smallestGap = Math.min(...gaps);
  const smallestGapIndex = gaps.indexOf(smallestGap);

  if (smallestGapIndex === gaps.length - 1) {
    return 0;
  }

  if (smallestGapIndex === 0) {
    return 1;
  }

  return 2;
}

function scoreTickLayout(
  indices: number[],
  resolveXPx: (index: number) => number,
  targetCount: number
) {
  if (indices.length < 2) {
    return {
      countDistance: Number.POSITIVE_INFINITY,
      edgePreference: Number.POSITIVE_INFINITY,
      score: Number.POSITIVE_INFINITY,
      symmetryPenalty: Number.POSITIVE_INFINITY,
    };
  }

  const pixelGaps: number[] = [];

  for (let i = 1; i < indices.length; i += 1) {
    const current = indices[i];
    const previous = indices[i - 1];

    if (current === undefined || previous === undefined) {
      continue;
    }

    pixelGaps.push(resolveXPx(current) - resolveXPx(previous));
  }

  const minGap = Math.min(...pixelGaps);
  const maxGap = Math.max(...pixelGaps);

  const meanGap =
    pixelGaps.reduce((sum, gap) => sum + gap, 0) / pixelGaps.length;

  const spreadRatio =
    meanGap > 0 ? (maxGap - minGap) / meanGap : maxGap - minGap;

  const countDistance = Math.abs(indices.length - targetCount);

  const gaps = indexGaps(indices);
  const smallestGap = Math.min(...gaps);
  const smallestGapIndex = gaps.indexOf(smallestGap);

  const interiorPenalty =
    smallestGapIndex > 0 && smallestGapIndex < gaps.length - 1 ? 0.08 : 0;

  const symmetryPenalty =
    gaps.reduce(
      (penalty, gap, index) =>
        penalty + Math.abs(gap - (gaps.at(-1 - index) ?? gap)),
      0
    ) / gaps.length;

  return {
    countDistance,
    edgePreference: smallestGapEdgePreference(indices),
    score:
      spreadRatio +
      0.1 * countDistance +
      interiorPenalty +
      symmetryPenalty * 0.02,
    symmetryPenalty,
  };
}

function isBetterTickLayout(
  next: TickLayoutScore,
  best: TickLayoutScore,
  nextCountDistance: number,
  bestCountDistance: number
) {
  if (next.score < best.score - 1e-6) {
    return true;
  }

  if (Math.abs(next.score - best.score) > 1e-6) {
    return false;
  }

  if (nextCountDistance < bestCountDistance) {
    return true;
  }

  if (nextCountDistance > bestCountDistance) {
    return false;
  }

  if (next.symmetryPenalty < best.symmetryPenalty - 1e-6) {
    return true;
  }

  if (next.symmetryPenalty > best.symmetryPenalty + 1e-6) {
    return false;
  }

  return next.edgePreference < best.edgePreference;
}

/**
 * Picks tick indices with the most even on-screen spacing. Tries
 * `targetCount ± 1` and evaluates every gap layout when feasible.
 */
export function selectEvenlySpacedIndices(
  length: number,
  targetCount: number,
  options?: {
    data?: ChartDatum[];
    dateLabels?: string[];
    xAccessor?: (d: ChartDatum) => Date;
    resolveXPx?: (index: number) => number;
  }
) {
  if (length <= 0) {
    return [];
  }

  if (length === 1) {
    return [0];
  }

  if (length <= targetCount) {
    return Array.from({ length }, (_, index) => index);
  }

  const resolveXPx = options?.resolveXPx ?? ((index: number) => index);

  const minCount = Math.max(2, targetCount - 1);
  const maxCount = Math.min(length, targetCount + 1);

  let bestIndices = indicesForTickCount(length, targetCount);
  let bestScore = scoreTickLayout(bestIndices, resolveXPx, targetCount);
  let bestCountDistance = bestScore.countDistance;

  for (let tickCount = minCount; tickCount <= maxCount; tickCount += 1) {
    for (const rawIndices of allIndexLayouts(length, tickCount)) {
      const indices =
        options?.data && options.dateLabels && options.xAccessor
          ? dedupeIndicesByLabel(
              rawIndices,
              options.data,
              options.dateLabels,
              options.xAccessor
            )
          : rawIndices;

      if (indices.length < 2) {
        continue;
      }

      const layoutScore = scoreTickLayout(indices, resolveXPx, targetCount);
      const countDistance = Math.abs(indices.length - targetCount);

      if (
        isBetterTickLayout(
          layoutScore,
          bestScore,
          countDistance,
          bestCountDistance
        )
      ) {
        bestIndices = indices;
        bestScore = layoutScore;
        bestCountDistance = countDistance;
      }
    }
  }

  return bestIndices;
}

function buildDataAlignedTicks({
  data,
  dateLabels,
  marginLeft,
  targetTickCount,
  xAccessor,
  xScale,
}: {
  data: ChartDatum[];
  dateLabels: string[];
  marginLeft: number;
  targetTickCount: number;
  xAccessor: (d: ChartDatum) => Date;
  xScale: (date: Date) => number | undefined;
}) {
  const seenLabels = new Set<string>();
  const ticks: AxisTick[] = [];

  const resolveXPx = (index: number) => {
    const point = data[index];

    if (!point) {
      return index;
    }

    return xScale(xAccessor(point)) ?? 0;
  };

  for (const index of selectEvenlySpacedIndices(data.length, targetTickCount, {
    data,
    dateLabels,
    resolveXPx,
    xAccessor,
  })) {
    const point = data[index];

    if (!point) {
      continue;
    }

    const date = xAccessor(point);
    const label = dateLabels[index] ?? shortDateFmt.format(date);

    if (seenLabels.has(label)) {
      continue;
    }

    seenLabels.add(label);
    ticks.push({
      date,
      label,
      x: (xScale(date) ?? 0) + marginLeft,
    });
  }

  return ticks;
}

function buildDomainTicks({
  marginLeft,
  numTicks,
  xScale,
}: {
  marginLeft: number;
  numTicks: number;
  xScale: {
    domain: () => Date[];
    (date: Date): number | undefined;
  };
}) {
  const [startDate, endDate] = xScale.domain();

  if (!(startDate && endDate)) {
    return [];
  }

  const startTime = startDate.getTime();
  const endTime = endDate.getTime();
  const timeRange = endTime - startTime;
  const tickCount = Math.max(2, numTicks);
  const seenLabels = new Set<string>();
  const ticks: AxisTick[] = [];

  for (let i = 0; i < tickCount; i += 1) {
    const t = i / (tickCount - 1);
    const date = new Date(startTime + t * timeRange);
    const label = shortDateFmt.format(date);

    if (seenLabels.has(label)) {
      continue;
    }

    seenLabels.add(label);
    ticks.push({
      date,
      label,
      x: (xScale(date) ?? 0) + marginLeft,
    });
  }

  return ticks;
}

function domainExtendsPastData(
  data: ChartDatum[],
  xAccessor: (d: ChartDatum) => Date,
  xScale: { domain: () => Date[] }
) {
  if (data.length === 0) {
    return false;
  }

  const [, domainEnd] = xScale.domain();
  const lastPoint = data.at(-1);

  if (!(domainEnd && lastPoint)) {
    return false;
  }

  return domainEnd.getTime() > xAccessor(lastPoint).getTime();
}

function appendProjectionTailTicks(
  ticks: AxisTick[],
  data: ChartDatum[],
  xAccessor: (d: ChartDatum) => Date,
  xScale: {
    domain: () => Date[];
    (date: Date): number | undefined;
  },
  marginLeft: number,
  maxExtraTicks: number
) {
  if (data.length === 0 || maxExtraTicks <= 0) {
    return ticks;
  }

  const lastPoint = data.at(-1);
  const [, domainEnd] = xScale.domain();

  if (!(lastPoint && domainEnd)) {
    return ticks;
  }

  const lastDate = xAccessor(lastPoint);
  const startTime = lastDate.getTime();
  const endTime = domainEnd.getTime();

  if (endTime <= startTime) {
    return ticks;
  }

  const seenLabels = new Set(ticks.map((tick) => tick.label));
  const extras: AxisTick[] = [];
  const extraCount = Math.min(maxExtraTicks, 3);

  for (let i = 1; i <= extraCount; i += 1) {
    const date = new Date(
      startTime + (i / (extraCount + 1)) * (endTime - startTime)
    );

    const label = shortDateFmt.format(date);

    if (seenLabels.has(label)) {
      continue;
    }

    seenLabels.add(label);
    extras.push({
      date,
      label,
      x: (xScale(date) ?? 0) + marginLeft,
    });
  }

  const endLabel = shortDateFmt.format(domainEnd);

  if (!seenLabels.has(endLabel)) {
    extras.push({
      date: domainEnd,
      label: endLabel,
      x: (xScale(domainEnd) ?? 0) + marginLeft,
    });
  }

  if (extras.length === 0) {
    return ticks;
  }

  return [...ticks, ...extras].toSorted((a, b) => a.x - b.x);
}

export function resolveResponsiveChartLabelCount(
  value: ChartLabelCount,
  containerWidth: number,
  fallback: number
) {
  if (isNumber(value)) {
    return value;
  }

  const candidates = [
    [1280, value.xl],
    [1024, value.lg],
    [768, value.md],
    [640, value.sm],
    [0, value.base],
  ] as const;

  return (
    candidates.find(
      ([minWidth, count]) => containerWidth >= minWidth && count !== undefined
    )?.[1] ?? fallback
  );
}

const XAxisInner = memo(
  ({
    numTicks = 5,
    tickerHalfWidth = 50,
    tickMode = "data",
    labels: labelsProp,
    container,
  }: XAxisProps & { container: HTMLDivElement }) => {
    const {
      xScale,
      margin,
      tooltipData,
      data,
      xAccessor,
      dateLabels: contextDateLabels,
      xDomain,
      width,
    } = useChart();

    const dateLabels = labelsProp ?? contextDateLabels;

    const resolvedNumTicks = useMemo(
      () => resolveResponsiveChartLabelCount(numTicks, width, 5),
      [numTicks, width]
    );

    const labelsToShow = useMemo(() => {
      const projectionExtendsScale =
        tickMode === "data" && domainExtendsPastData(data, xAccessor, xScale);

      if (tickMode === "domain") {
        return buildDomainTicks({
          marginLeft: margin.left,
          numTicks: resolvedNumTicks,
          xScale,
        });
      }

      if (projectionExtendsScale && xDomain === undefined) {
        return buildDomainTicks({
          marginLeft: margin.left,
          numTicks: resolvedNumTicks,
          xScale,
        });
      }

      const dataTicks = buildDataAlignedTicks({
        data,
        dateLabels,
        marginLeft: margin.left,
        targetTickCount: resolvedNumTicks,
        xAccessor,
        xScale,
      });

      if (projectionExtendsScale && xDomain !== undefined) {
        return appendProjectionTailTicks(
          dataTicks,
          data,
          xAccessor,
          xScale,
          margin.left,
          Math.max(1, resolvedNumTicks - dataTicks.length + 1)
        );
      }

      return dataTicks;
    }, [
      tickMode,
      xDomain,
      data,
      dateLabels,
      xAccessor,
      xScale,
      margin.left,
      resolvedNumTicks,
    ]);

    const isHovering = tooltipData !== null;
    const crosshairX = tooltipData ? tooltipData.x + margin.left : null;

    const hoveredLabel = tooltipData
      ? (dateLabels[tooltipData.index] ??
        shortDateFmt.format(xAccessor(tooltipData.point)))
      : null;

    return createPortal(
      <div className="pointer-events-none absolute inset-0">
        {labelsToShow.map((item) => (
          <XAxisLabel
            animatePosition={xDomain === undefined}
            crosshairX={crosshairX}
            hoveredLabel={hoveredLabel}
            isHovering={isHovering}
            key={`${item.date.getTime()}-${item.x}`}
            label={item.label}
            tickerHalfWidth={tickerHalfWidth}
            x={item.x}
          />
        ))}
      </div>,
      container
    );
  }
);

XAxisInner.displayName = "XAxisInner";

export function XAxis(props: XAxisProps) {
  const { containerRef } = useChartStable();

  const container = useChartPortalContainer(containerRef);

  if (!container) {
    return null;
  }

  return <XAxisInner {...props} container={container} />;
}

XAxis.displayName = "XAxis";

export interface ResponsiveChartLabelCount {
  base?: number;
  lg?: number;
  md?: number;
  sm?: number;
  xl?: number;
}

export type ChartLabelCount = number | ResponsiveChartLabelCount;

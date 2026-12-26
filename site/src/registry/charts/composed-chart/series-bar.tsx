"use client";

import type { Transition } from "motion/react";

import { useMemo } from "react";

import { motion } from "motion/react";

import { chartCssVars, useChart } from "../chart-core/chart-context";
import { useChartLegendHover } from "../chart-core/legend-hover";
import { transitionWithDelay } from "../chart-utils/animation";
import { isNumber } from "../chart-utils/type-guards";
import { computeSeriesBarWidth } from "../series-bar-layout/series-bar-layout";

function computeSeriesBarLayout(input: {
  stacked: boolean;
  composedStackOffsets: Map<number, Map<string, number>> | undefined;
  rowIndex: number;
  dataKey: string;
  value: number;
  yScale: (n: number) => number | undefined;
  innerHeight: number;
  xCenter: number;
  barWidth: number;
  seriesCount: number;
  gap: number;
  seriesIndex: number;
  stackGap: number;
  isLastSeries: boolean;
  radius: number;
}) {
  const {
    stacked,
    composedStackOffsets,
    rowIndex,
    dataKey,
    value,
    yScale,
    innerHeight,
    xCenter,
    barWidth,
    seriesCount,
    gap,
    seriesIndex,
    stackGap,
    isLastSeries,
    radius,
  } = input;

  if (stacked && composedStackOffsets) {
    const offset = composedStackOffsets.get(rowIndex)?.get(dataKey) ?? 0;
    const valuePos = yScale(value) ?? 0;
    let barHeight = innerHeight - valuePos;
    const offsetY = yScale(offset) ?? innerHeight;
    const gapOffset = seriesIndex * stackGap;
    const valueY = offsetY - barHeight - gapOffset;

    if (!isLastSeries && stackGap > 0) {
      barHeight = Math.max(0, barHeight - stackGap);
    }

    const barLeft = xCenter - barWidth / 2;
    const applyRounding = stackGap > 0 || isLastSeries;

    return {
      barHeight,
      barLeft,
      effectiveRadius: applyRounding ? radius : 0,
      valueY,
    };
  }

  const groupWidth =
    seriesCount * barWidth + (seriesCount > 1 ? (seriesCount - 1) * gap : 0);

  const valueY = yScale(value) ?? innerHeight;

  return {
    barHeight: innerHeight - valueY,
    barLeft: xCenter - groupWidth / 2 + seriesIndex * (barWidth + gap),
    effectiveRadius: radius,
    valueY,
  };
}

export interface SeriesBarProps {
  /** Animate grow from baseline. @default true */
  animate?: boolean;
  /** Key in data for bar height (y value) */
  dataKey: string;
  /** Opacity for non-hovered bars when another point is hovered (matches BarChart). @default 0.3 */
  fadedOpacity?: number;
  /** Fill color. @default var(--color-chart-1) */
  fill?: string;
  /** Corner radius for bar top corners (`0` = square tops, like `Bar` `lineCap="butt"`). @default 0 */
  radius?: number;
  /** Tooltip dot color when fill is gradient/pattern. @default fill */
  stroke?: string;
}

function SeriesBarRect({
  x,
  y,
  barWidth,
  barHeight,
  fill,
  radius,
  index,
  innerHeight,
  calculatedStaggerDelay,
  enterTransition,
  revealEpoch,
  isFaded,
  fadedOpacity,
}: SeriesBarRectProps) {
  const enterAnim = transitionWithDelay(
    enterTransition,
    index * calculatedStaggerDelay
  );

  return (
    <motion.rect
      animate={{
        height: barHeight,
        opacity: isFaded ? fadedOpacity : 1,
        y,
      }}
      fill={fill}
      initial={{ height: 0, opacity: 1, y: innerHeight }}
      key={`series-bar-${index}-${revealEpoch}`}
      rx={radius}
      ry={radius}
      transition={enterAnim}
      width={barWidth}
      x={x}
    />
  );
}

export function SeriesBar({
  dataKey,
  fill = chartCssVars.linePrimary,
  radius = 0,
  animate = true,
  fadedOpacity = 0.3,
}: SeriesBarProps) {
  const {
    data,
    xScale,
    yScale,
    xAccessor,
    innerHeight,
    innerWidth,
    columnWidth,
    isLoaded,
    animationDuration,
    enterTransition,
    revealEpoch = 0,
    barScale,
    composedBarDataKeys,
    composedBarSize,
    composedMaxBarSize,
    composedBarGap,
    composedStacked,
    composedStackOffsets,
    composedStackGap,
    tooltipData,
  } = useChart();

  const barKeys = useMemo(() => {
    if (composedBarDataKeys && composedBarDataKeys.length > 0) {
      return composedBarDataKeys;
    }

    return [dataKey];
  }, [composedBarDataKeys, dataKey]);

  const seriesIndex = useMemo(() => {
    const idx = barKeys.indexOf(dataKey);

    return idx === -1 ? 0 : idx;
  }, [barKeys, dataKey]);

  const n = barKeys.length;
  const gap = composedBarGap ?? 4;
  const stackGap = composedStackGap ?? 0;

  const stacked =
    Boolean(composedStacked) &&
    composedStackOffsets !== undefined &&
    composedBarDataKeys !== undefined &&
    composedBarDataKeys.length > 0;

  const isLastSeries = seriesIndex === n - 1;

  const barWidth = useMemo(
    () =>
      computeSeriesBarWidth({
        columnWidth,
        composedBarGap: gap,
        composedBarSize,
        composedMaxBarSize,
        dataLength: data.length,
        innerWidth,
        seriesCount: n,
        stacked,
      }),
    [
      columnWidth,
      composedBarSize,
      composedMaxBarSize,
      data.length,
      gap,
      innerWidth,
      n,
      stacked,
    ]
  );

  const totalAnimDuration = animationDuration || 1100;
  const staggerSpread = totalAnimDuration * 0.4;

  const calculatedStaggerDelay =
    data.length > 1 ? staggerSpread / 1000 / data.length : 0;

  const { hoveredIndex: legendHoveredIndex } = useChartLegendHover();

  const isLegendDimmed =
    legendHoveredIndex !== null && legendHoveredIndex !== seriesIndex;

  const hoveredIndex = tooltipData?.index ?? null;

  if (barScale) {
    console.warn(
      "SeriesBar is for time-based ComposedChart / LineChart context. Use Bar inside BarChart for categorical x."
    );

    return null;
  }

  return (
    <g data-slot="series-bar">
      {data.map((d, i) => {
        const value = d[dataKey];

        if (!isNumber(value)) {
          return null;
        }

        const xCenter = xScale(xAccessor(d)) ?? 0;

        const { barLeft, valueY, barHeight, effectiveRadius } =
          computeSeriesBarLayout({
            barWidth,
            composedStackOffsets,
            dataKey,
            gap,
            innerHeight,
            isLastSeries,
            radius,
            rowIndex: i,
            seriesCount: n,
            seriesIndex,
            stacked,
            stackGap,
            value,
            xCenter,
            yScale,
          });

        const categoryLabel = String(xAccessor(d).getTime());

        const isFaded =
          (hoveredIndex !== null && hoveredIndex !== i) || isLegendDimmed;

        if (animate && !isLoaded) {
          return (
            <SeriesBarRect
              barHeight={barHeight}
              barWidth={barWidth}
              calculatedStaggerDelay={calculatedStaggerDelay}
              enterTransition={enterTransition}
              fadedOpacity={fadedOpacity}
              fill={fill}
              index={i}
              innerHeight={innerHeight}
              isFaded={isFaded}
              key={`${dataKey}-${categoryLabel}-${revealEpoch}`}
              radius={effectiveRadius}
              revealEpoch={revealEpoch}
              x={barLeft}
              y={valueY}
            />
          );
        }

        return (
          <rect
            // oxlint-disable-next-line shadcn/no-arbitrary-values -- the CSS keyword, Tailwind's own curve is a different one
            className="transition-opacity duration-150 ease-[ease-in-out]"
            fill={fill}
            height={barHeight}
            key={`${dataKey}-${categoryLabel}`}
            opacity={isFaded ? fadedOpacity : 1}
            rx={effectiveRadius}
            ry={effectiveRadius}
            width={barWidth}
            x={barLeft}
            y={valueY}
          />
        );
      })}
    </g>
  );
}

SeriesBar.displayName = "SeriesBar";

interface SeriesBarRectProps {
  barHeight: number;
  barWidth: number;
  calculatedStaggerDelay: number;
  enterTransition?: Transition;
  fadedOpacity: number;
  fill: string;
  index: number;
  innerHeight: number;
  isFaded: boolean;
  radius: number;
  revealEpoch: number;
  x: number;
  y: number;
}

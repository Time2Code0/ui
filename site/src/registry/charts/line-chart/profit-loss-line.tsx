"use client";

import type { CurveFactory } from "d3-shape";
import type { ReactNode } from "react";
import type { ChartDatum } from "../chart-utils/chart-data";
import type { FadeEdges } from "../chart-utils/fade-edges";

import { createContext, use, useCallback, useId, useMemo } from "react";

import { curveLinear } from "d3-shape";

import { useChart, useChartStable } from "../chart-core/chart-context";
import { linePath } from "../chart-core/line-path";
import { readNumber, toDate } from "../chart-utils/chart-data";
import { fadeGradientStops, resolveFadeSides } from "../chart-utils/fade-edges";
import { isNumber } from "../chart-utils/type-guards";

/** Semantic trend colors from the base success / destructive tokens. */
export const PROFIT_LOSS_POSITIVE_COLOR = "var(--color-success-foreground)";

export const PROFIT_LOSS_NEGATIVE_COLOR = "var(--color-destructive-foreground)";

const LEGEND_DIM_OPACITY = 0.25;

export function profitLossColor(value: number) {
  return value >= 0 ? PROFIT_LOSS_POSITIVE_COLOR : PROFIT_LOSS_NEGATIVE_COLOR;
}

export const PROFIT_LOSS_TOOLTIP_LABEL_FALLBACK = "Profit/Loss";

export function resolveProfitLossTooltipLabel(label: string) {
  const trimmed = label.trim();

  return trimmed || PROFIT_LOSS_TOOLTIP_LABEL_FALLBACK;
}

export interface ProfitLossLineProps {
  /** Curve function. @default curveLinear */
  curve?: CurveFactory;
  /** Key in data for y values */
  dataKey: string;
  /**
   * Fade the line stroke toward transparent at the chart edges.
   * @default false
   */
  fadeEdges?: FadeEdges;
  /** Color for loss segments @default var(--color-destructive-foreground) */
  negativeColor?: string;
  /** Color for profit segments @default var(--color-success-foreground) */
  positiveColor?: string;
  /** Line width @default 2.5 */
  strokeWidth?: number;
  /** Key in data for x values @default "date" */
  xDataKey?: string;
}

function segmentLegendIndex(isPositive: boolean) {
  return isPositive ? 0 : 1;
}

function resolveSign(value: number, fallback: SegmentSign) {
  if (value > 0) {
    return "positive" as const;
  }

  if (value < 0) {
    return "negative" as const;
  }

  return fallback;
}

function findInitialSign(data: ChartDatum[], dataKey: string) {
  for (const row of data) {
    const value = row[dataKey];

    if (!isNumber(value)) {
      continue;
    }

    if (value > 0) {
      return "positive" as const;
    }

    if (value < 0) {
      return "negative" as const;
    }
  }

  return "positive" as const;
}

function interpolateZeroCrossing(
  a: ChartDatum,
  b: ChartDatum,
  dataKey: string,
  xDataKey: string,
  xAccessor: (d: ChartDatum) => Date
) {
  const ya = readNumber(a, dataKey) ?? 0;
  const yb = readNumber(b, dataKey) ?? 0;
  const t = ya / (ya - yb);
  const start = xAccessor(a).getTime();
  const end = xAccessor(b).getTime();
  const crossDate = new Date(start + t * (end - start));

  return {
    ...a,
    [xDataKey]: crossDate,
    [dataKey]: 0,
  };
}

function splitProfitLossSegments({
  data,
  dataKey,
  xDataKey = "date",
  xAccessor,
}: {
  data: ChartDatum[];
  dataKey: string;
  xDataKey?: string;
  xAccessor: (d: ChartDatum) => Date;
}) {
  if (data.length === 0) {
    return [];
  }

  const segments: ProfitLossSegment[] = [];
  let currentSign = findInitialSign(data, dataKey);
  const [firstPoint] = data;

  if (!firstPoint) {
    return [];
  }

  let currentSegment: ChartDatum[] = [firstPoint];

  for (let i = 0; i < data.length - 1; i += 1) {
    const a = data[i];
    const b = data[i + 1];

    if (!(a && b)) {
      continue;
    }

    const ya = a[dataKey];
    const yb = b[dataKey];

    if (
      isNumber(ya) &&
      isNumber(yb) &&
      ya !== 0 &&
      yb !== 0 &&
      Math.sign(ya) !== Math.sign(yb)
    ) {
      const cross = interpolateZeroCrossing(a, b, dataKey, xDataKey, xAccessor);
      currentSegment.push(cross);
      segments.push({
        data: currentSegment,
        isPositive: currentSign === "positive",
      });
      currentSegment = [cross, b];
      currentSign = resolveSign(yb, currentSign);
      continue;
    }

    currentSegment.push(b);

    if (isNumber(yb) && yb !== 0) {
      currentSign = resolveSign(yb, currentSign);
    }
  }

  if (currentSegment.length > 0) {
    segments.push({
      data: currentSegment,
      isPositive: currentSign === "positive",
    });
  }

  return segments;
}

const ProfitLossLegendHoverContext =
  createContext<ProfitLossLegendHoverContextValue | null>(null);

function useProfitLossLegendHover() {
  const context = use(ProfitLossLegendHoverContext);

  return context ?? { hoveredIndex: null };
}

export function ProfitLossLine({
  dataKey,
  xDataKey = "date",
  strokeWidth = 2.5,
  positiveColor = PROFIT_LOSS_POSITIVE_COLOR,
  negativeColor = PROFIT_LOSS_NEGATIVE_COLOR,
  curve = curveLinear,
  fadeEdges = false,
}: ProfitLossLineProps) {
  const { tooltipData } = useChart();
  const { hoveredIndex } = useProfitLossLegendHover();

  const { renderData, xScale, yScale, xAccessor, innerWidth } =
    useChartStable();

  const reactId = useId();
  const fadeSides = resolveFadeSides(fadeEdges);
  const fadeStops = fadeSides.any ? fadeGradientStops(fadeSides) : null;
  const positiveGradientId = `profit-loss-gradient-pos-${dataKey}-${reactId}`;
  const negativeGradientId = `profit-loss-gradient-neg-${dataKey}-${reactId}`;

  const focusedLegendIndex = useMemo(() => {
    if (hoveredIndex !== null) {
      return hoveredIndex;
    }

    if (!tooltipData) {
      return null;
    }

    const value = tooltipData.point[dataKey];

    if (!isNumber(value)) {
      return null;
    }

    return segmentLegendIndex(value >= 0);
  }, [dataKey, hoveredIndex, tooltipData]);

  const segments = useMemo(
    () =>
      splitProfitLossSegments({
        data: renderData,
        dataKey,
        xAccessor,
        xDataKey,
      }),
    [dataKey, renderData, xAccessor, xDataKey]
  );

  const getX = useCallback(
    (d: ChartDatum) => xScale(xAccessor(d)) ?? 0,
    [xAccessor, xScale]
  );

  const getY = useCallback(
    (d: ChartDatum) => {
      const value = d[dataKey];

      return isNumber(value) ? (yScale(value) ?? 0) : 0;
    },
    [dataKey, yScale]
  );

  return (
    <>
      {fadeStops ? (
        <defs>
          <linearGradient
            gradientUnits="userSpaceOnUse"
            id={positiveGradientId}
            x1={0}
            x2={innerWidth}
            y1={0}
            y2={0}
          >
            {fadeStops.map((stop) => (
              <stop
                key={stop.offset}
                offset={stop.offset}
                stopColor={positiveColor}
                stopOpacity={stop.opacity}
              />
            ))}
          </linearGradient>
          <linearGradient
            gradientUnits="userSpaceOnUse"
            id={negativeGradientId}
            x1={0}
            x2={innerWidth}
            y1={0}
            y2={0}
          >
            {fadeStops.map((stop) => (
              <stop
                key={stop.offset}
                offset={stop.offset}
                stopColor={negativeColor}
                stopOpacity={stop.opacity}
              />
            ))}
          </linearGradient>
        </defs>
      ) : null}
      {segments.map((segment) => {
        const isDimmed =
          focusedLegendIndex !== null &&
          focusedLegendIndex !== segmentLegendIndex(segment.isPositive);

        const [firstPoint] = segment.data;
        const lastPoint = segment.data.at(-1);
        const segmentKey = `${dataKey}-${segment.isPositive ? "pos" : "neg"}-${toDate(firstPoint?.[xDataKey]).getTime()}-${toDate(lastPoint?.[xDataKey]).getTime()}`;
        const stroke = segment.isPositive ? positiveColor : negativeColor;

        const segmentStroke = fadeStops
          ? `url(#${segment.isPositive ? positiveGradientId : negativeGradientId})`
          : stroke;

        return (
          <g
            key={segmentKey}
            opacity={isDimmed ? LEGEND_DIM_OPACITY : 1}
            // oxlint-disable-next-line shadcn/no-arbitrary-values -- the CSS keyword, Tailwind's own curve is a different one
            className="transition-opacity duration-200 ease-[ease-in-out]"
          >
            <path
              d={linePath(segment.data, { curve, x: getX, y: getY })}
              fill="none"
              stroke={segmentStroke}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={strokeWidth}
            />
          </g>
        );
      })}
    </>
  );
}

ProfitLossLine.displayName = "ProfitLossLine";

type SegmentSign = "positive" | "negative";

interface ProfitLossSegment {
  data: ChartDatum[];
  isPositive: boolean;
}

interface ProfitLossLegendHoverContextValue {
  hoveredIndex: number | null;
}

export function ProfitLossLegendHoverProvider({
  hoveredIndex,
  children,
}: {
  hoveredIndex: number | null;
  children: ReactNode;
}) {
  const context = useMemo(() => ({ hoveredIndex }), [hoveredIndex]);

  return (
    <ProfitLossLegendHoverContext.Provider value={context}>
      {children}
    </ProfitLossLegendHoverContext.Provider>
  );
}

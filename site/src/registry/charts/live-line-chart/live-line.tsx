"use client";

import type { CurveFactory } from "d3-shape";
import type { ChartDatum } from "../chart-utils/chart-data";

import { useCallback, useId, useMemo } from "react";

import { curveMonotoneX } from "d3-shape";
import { motion } from "motion/react";

import { chartCssVars, useChart } from "../chart-core/chart-context";
import { areaPath, linePath } from "../chart-core/line-path";
import { readNumber } from "../chart-utils/chart-data";
import { isNumber } from "../chart-utils/type-guards";

export type Momentum = "up" | "down" | "flat";

export interface MomentumColors {
  down: string;
  flat: string;
  up: string;
}

export function detectMomentum(
  data: ChartDatum[],
  dataKey: string,
  lookback = 20
) {
  if (data.length < 5) {
    return "flat";
  }

  const start = Math.max(0, data.length - lookback);
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;

  for (let i = start; i < data.length; i += 1) {
    const v = data[i]?.[dataKey];

    if (isNumber(v)) {
      if (v < min) {
        min = v;
      }

      if (v > max) {
        max = v;
      }
    }
  }

  const range = max - min;

  if (range === 0) {
    return "flat";
  }

  const tailStart = Math.max(start, data.length - 5);
  const first = readNumber(data[tailStart], dataKey) ?? 0;
  const last = readNumber(data.at(-1), dataKey) ?? 0;
  const delta = last - first;
  const threshold = range * 0.12;

  if (delta > threshold) {
    return "up";
  }

  if (delta < -threshold) {
    return "down";
  }

  return "flat";
}

export interface LiveLineProps {
  /** Show value badge pill at the live tip. @default true */
  badge?: boolean;
  /** Curve function. @default curveMonotoneX */
  curve?: CurveFactory;
  /** Key in data to use for y values */
  dataKey: string;
  /** Radius of the live dot. @default 4 */
  dotSize?: number;
  /** Show gradient fill under the curve. @default true */
  fill?: boolean;
  /** Value label formatter for the badge */
  formatValue?: (v: number) => string;
  /**
   * When set, the line/fill color changes based on momentum direction.
   * Overrides `stroke` for the line and fill (dot always uses momentum colors).
   */
  momentumColors?: MomentumColors;
  /** Show pulsing live dot at the right edge. @default true */
  pulse?: boolean;
  /** Stroke color. @default var(--color-chart-1) */
  stroke?: string;
  /** Stroke width. @default 2 */
  strokeWidth?: number;
}

const formatTwoDecimals = (value: number) => value.toFixed(2);

function LiveFadeMask({ fadeFrom, id }: { fadeFrom: number; id: string }) {
  const { innerHeight, innerWidth } = useChart();
  const gradientId = `${id}-gradient`;

  return (
    <>
      <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0%" stopColor="var(--color-white)" stopOpacity={0} />
        <stop offset="4%" stopColor="var(--color-white)" stopOpacity={1} />
        {fadeFrom < innerWidth - 1 ? (
          <>
            <stop
              offset={`${(fadeFrom / innerWidth) * 100}%`}
              stopColor="var(--color-white)"
              stopOpacity={1}
            />
            <stop
              offset="100%"
              stopColor="var(--color-white)"
              stopOpacity={0}
            />
          </>
        ) : (
          <stop offset="100%" stopColor="var(--color-white)" stopOpacity={1} />
        )}
      </linearGradient>
      <mask id={id}>
        <rect
          fill={`url(#${gradientId})`}
          height={innerHeight + 40}
          width={innerWidth}
          x={0}
          y={-20}
        />
      </mask>
    </>
  );
}

function LivePulse({
  color,
  radius,
  x,
  y,
}: {
  color: string;
  radius: number;
  x: number;
  y: number;
}) {
  return (
    <circle
      cx={x}
      cy={y}
      fill="none"
      opacity={0.4}
      r={radius * 2}
      stroke={color}
      strokeWidth={1.5}
    >
      <animate
        attributeName="r"
        dur="1.5s"
        from={String(radius)}
        repeatCount="indefinite"
        to={String(radius * 3.5)}
      />
      <animate
        attributeName="opacity"
        dur="1.5s"
        from="0.5"
        repeatCount="indefinite"
        to="0"
      />
    </circle>
  );
}

function LiveBadge({ text, x, y }: { text: string; x: number; y: number }) {
  return (
    <g transform={`translate(${x + 12},${y})`}>
      <rect
        fill="var(--color-background)"
        height={24}
        opacity={0.95}
        rx={6}
        width={text.length * 7.5 + 16}
        x={0}
        y={-12}
      />
      <text
        fill="var(--color-foreground)"
        fontFamily="SF Mono, Menlo, Monaco, monospace"
        fontSize={11}
        fontWeight={500}
        x={8}
        y={4}
      >
        {text}
      </text>
    </g>
  );
}

function useLivePoint(dataKey: string) {
  const { data, innerWidth, xAccessor, xScale, yScale } = useChart();
  const point = data.at(-2) ?? data.at(-1);
  const value = point ? (readNumber(point, dataKey) ?? 0) : 0;

  return {
    value,
    x: point ? (xScale(xAccessor(point)) ?? 0) : innerWidth,
    y: yScale(value) ?? 0,
  };
}

export function LiveLine({
  dataKey,
  stroke = chartCssVars.linePrimary,
  strokeWidth = 2,
  curve = curveMonotoneX,
  fill = true,
  pulse = true,
  dotSize = 4,
  badge = true,
  formatValue = formatTwoDecimals,
  momentumColors,
}: LiveLineProps) {
  const { data, xScale, yScale, innerWidth, xAccessor, lines, tooltipData } =
    useChart();

  const isScrubbing = tooltipData !== null;

  const uid = useId();
  const gradientId = `live-line-grad-${uid}`;
  const areaGradientId = `live-area-grad-${uid}`;
  const fadeMaskId = `live-fade-mask-${uid}`;

  const getX = useCallback(
    (d: ChartDatum) => xScale(xAccessor(d)) ?? 0,
    [xScale, xAccessor]
  );

  const getY = useCallback(
    (d: ChartDatum) => {
      const v = d[dataKey];

      return isNumber(v) ? (yScale(v) ?? 0) : 0;
    },
    [dataKey, yScale]
  );

  const { value: liveValue, x: liveDotX, y: liveDotY } = useLivePoint(dataKey);

  const momentum = useMemo(
    () => detectMomentum(data, dataKey),
    [data, dataKey]
  );

  const dotMomentumColors = momentumColors ?? {
    down: "var(--color-chart-5)",
    flat: stroke,
    up: "var(--color-chart-1)",
  };

  const dotColor = dotMomentumColors[momentum];

  const lineConfig = lines.find((l) => l.dataKey === dataKey);
  const baseStroke = lineConfig?.stroke ?? stroke;
  const resolvedStroke = momentumColors ? momentumColors[momentum] : baseStroke;

  return (
    <>
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={resolvedStroke} stopOpacity={1} />
          <stop offset="100%" stopColor={resolvedStroke} stopOpacity={0.6} />
        </linearGradient>
        <linearGradient id={areaGradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={resolvedStroke} stopOpacity={0.1} />
          <stop offset="100%" stopColor={resolvedStroke} stopOpacity={0} />
        </linearGradient>
        <LiveFadeMask fadeFrom={liveDotX} id={fadeMaskId} />
      </defs>

      {fill && data.length > 1 && (
        <g mask={`url(#${fadeMaskId})`}>
          <path
            d={areaPath(data, { curve, x: getX, y: getY, yScale })}
            fill={`url(#${areaGradientId})`}
            strokeWidth={0}
          />
        </g>
      )}

      {data.length > 1 && (
        <g mask={`url(#${fadeMaskId})`}>
          <path
            d={linePath(data, { curve, x: getX, y: getY })}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={strokeWidth}
          />
        </g>
      )}

      <line
        opacity={0.25}
        stroke={resolvedStroke}
        strokeDasharray="4,4"
        strokeWidth={1}
        x1={0}
        x2={innerWidth}
        y1={liveDotY}
        y2={liveDotY}
      />

      <motion.g
        animate={{ opacity: isScrubbing ? 0.25 : 1 }}
        // WARNING: an SVG <g> has no readable opacity, so without `initial={false}` Motion animates from `undefined`.
        initial={false}
        transition={{ duration: 0.3, ease: "easeInOut" }}
      >
        <g>
          {pulse ? (
            <LivePulse
              color={dotColor}
              radius={dotSize}
              x={liveDotX}
              y={liveDotY}
            />
          ) : null}
          <circle
            cx={liveDotX}
            cy={liveDotY}
            fill={dotColor}
            opacity={0.1}
            r={dotSize + 2}
          />
          <circle
            cx={liveDotX}
            cy={liveDotY}
            fill={dotColor}
            r={dotSize}
            stroke={chartCssVars.background}
            strokeWidth={2}
          />
        </g>

        {badge ? (
          <LiveBadge text={formatValue(liveValue)} x={liveDotX} y={liveDotY} />
        ) : null}
      </motion.g>
    </>
  );
}

LiveLine.displayName = "LiveLine";

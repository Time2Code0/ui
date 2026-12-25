"use client";

import type { SeriesMarkersProps } from "../chart-series-markers/series-markers";

import { useCallback, useId } from "react";

import { useChartStable } from "../chart-core/chart-context";
import {
  scatterJitterOffset,
  useScatterJitter,
} from "../chart-core/scatter-jitter";
import { SeriesMarkers } from "../chart-series-markers/series-markers";

/**
 * How non-active points are de-emphasised while hovering.
 * - `"opacity"` — fade to `inactiveOpacity` (default)
 * - `"blur"` — fade to `inactiveOpacity` and blur by `inactiveBlur` px
 */
export type ScatterInactiveMode = "opacity" | "blur";

export interface ScatterProps extends Omit<
  SeriesMarkersProps,
  "animate" | "getPointOffset"
> {
  /** Whether to animate points with clip reveal. @default true */
  animate?: boolean;
  /** Blur in px for non-active points when `inactiveMode="blur"`. @default 2 */
  inactiveBlur?: number;
  /** De-emphasis style for non-active points while hovering. @default "opacity" */
  inactiveMode?: ScatterInactiveMode;
  /** Opacity for non-active points while hovering. @default 0.3 */
  inactiveOpacity?: number;
  /**
   * Outer ring stroke width in px. Rings are opt-in — set e.g. `2` to draw an
   * offset ring around each point (see `ringGap`).
   * @default 0
   */
  strokeWidth?: number;
  /** Y-scale group id (Recharts `yAxisId`). @default "left" */
  yAxisId?: string | number;
  /**
   * Color each dot by its vertical position using a chart-space linear gradient.
   * Lower values use `from`; higher values use `to`. Default stops: red (bottom) → green (top).
   */
  yGradient?: boolean | { from?: string; to?: string };
}

const DEFAULT_Y_GRADIENT_FROM = "var(--color-destructive-foreground)";
const DEFAULT_Y_GRADIENT_TO = "var(--color-success-foreground)";

export function Scatter({
  dataKey,
  fill,
  stroke,
  strokeWidth = 0,
  ringGap = 2,
  outlineWidth = 0,
  outlineColor,
  radius = 5,
  animate = true,
  fadeOnHover = true,
  inactiveOpacity = 0.3,
  inactiveMode = "opacity",
  inactiveBlur = 2,
  enterBlur = 2,
  showActiveHighlight = true,
  yGradient,
}: ScatterProps) {
  const { innerHeight } = useChartStable();
  const jitter = useScatterJitter();

  const getPointOffset = useCallback(
    (index: number, seriesIndex: number) =>
      jitter ? scatterJitterOffset(jitter, index, seriesIndex) : { x: 0, y: 0 },
    [jitter]
  );

  const yGradientConfig = (() => {
    if (yGradient === undefined || yGradient === false) {
      return null;
    }

    if (yGradient === true) {
      return { from: DEFAULT_Y_GRADIENT_FROM, to: DEFAULT_Y_GRADIENT_TO };
    }

    return {
      from: yGradient.from ?? DEFAULT_Y_GRADIENT_FROM,
      to: yGradient.to ?? DEFAULT_Y_GRADIENT_TO,
    };
  })();

  const yGradientId = `scatter-y-gradient-${useId().replaceAll(":", "")}`;
  const gradientFill = yGradientConfig ? `url(#${yGradientId})` : undefined;

  const resolvedFill = gradientFill ?? fill;

  const resolvedStroke =
    stroke ??
    (gradientFill !== undefined && gradientFill !== ""
      ? gradientFill
      : undefined);

  return (
    <>
      {yGradientConfig ? (
        <defs>
          <linearGradient
            gradientUnits="userSpaceOnUse"
            id={yGradientId}
            x1={0}
            x2={0}
            y1={innerHeight}
            y2={0}
          >
            <stop offset="0%" stopColor={yGradientConfig.from} />
            <stop offset="100%" stopColor={yGradientConfig.to} />
          </linearGradient>
        </defs>
      ) : null}
      <SeriesMarkers
        animate={animate}
        dataKey={dataKey}
        enterBlur={enterBlur}
        fadeOnHover={fadeOnHover}
        fill={resolvedFill}
        getPointOffset={jitter ? getPointOffset : undefined}
        inactiveBlur={inactiveMode === "blur" ? inactiveBlur : 0}
        inactiveOpacity={inactiveOpacity}
        outlineColor={outlineColor}
        outlineWidth={outlineWidth}
        radius={radius}
        ringGap={ringGap}
        showActiveHighlight={showActiveHighlight}
        stroke={resolvedStroke}
        strokeWidth={strokeWidth}
      />
    </>
  );
}

Scatter.displayName = "Scatter";

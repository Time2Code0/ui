"use client";

import type { SpringConfig } from "../chart-core/chart-config-context";

import { useEffect } from "react";

import { motion, useSpring } from "motion/react";

import { useChartConfig } from "../chart-core/chart-config-context";
import { chartCssVars } from "../chart-core/chart-context";
import { isNumber } from "../chart-utils/type-guards";

export type IndicatorWidth = number | "line" | "thin" | "medium" | "thick";

export interface TooltipIndicatorProps {
  /** Animate position with a spring. @default true */
  animate?: boolean;
  /** Primary color at edges (10% and 90%) */
  colorEdge?: string;
  /** Secondary color at center (50%) */
  colorMid?: string;
  /** Width of a single column/day in pixels. Required when using `span`. */
  columnWidth?: number;
  /** Vertical fade: both ends, top, bottom, or none (solid). */
  fadeEdges?: IndicatorFadeEdges | boolean;
  /** Fade zone size as a percentage of indicator height. @default 10 */
  fadeLength?: number;
  /** Unique ID for the gradient */
  gradientId?: string;
  /** Height of the indicator */
  height: number;
  /**
   * Number of columns/days to span, with current point centered.
   * Requires `columnWidth` to be set.
   */
  span?: number;
  /** Per-chart override; falls back to `ChartConfigProvider.tooltipSpring`. */
  springConfig?: SpringConfig;
  /** SVG stroke dash pattern. When set, renders a dashed stroke instead of a solid fill. */
  strokeDasharray?: string;
  /** Whether the indicator is visible */
  visible: boolean;
  /**
   * Width of the indicator - number (pixels) or preset.
   * Ignored if `span` is provided.
   */
  width?: IndicatorWidth;
  /** X position in pixels (center of the indicator) */
  x: number;
}

function resolveWidth(width: IndicatorWidth) {
  if (isNumber(width)) {
    return width;
  }

  switch (width) {
    case "line": {
      return 1;
    }

    case "thin": {
      return 2;
    }

    case "medium": {
      return 4;
    }

    case "thick": {
      return 8;
    }

    default: {
      return 1;
    }
  }
}

function resolveVerticalFadeSides(fade: IndicatorFadeEdges | boolean) {
  if (fade === false || fade === "none") {
    return { any: false, bottom: false, top: false };
  }

  if (fade === true || fade === "both") {
    return { any: true, bottom: true, top: true };
  }

  if (fade === "top") {
    return { any: true, bottom: false, top: true };
  }

  return { any: true, bottom: true, top: false };
}

function indicatorFadeGradientStops(
  sides: VerticalFadeSides,
  fadeLengthPercent = 10
) {
  const fade = Math.min(40, Math.max(2, fadeLengthPercent));
  const innerEnd = 100 - fade;

  if (!sides.any) {
    return [{ offset: "0%", opacity: 1 }];
  }

  if (sides.top && sides.bottom) {
    return [
      { offset: "0%", opacity: 0 },
      { offset: `${fade}%`, opacity: 1 },
      { offset: "50%", opacity: 1 },
      { offset: `${innerEnd}%`, opacity: 1 },
      { offset: "100%", opacity: 0 },
    ];
  }

  if (sides.top) {
    return [
      { offset: "0%", opacity: 0 },
      { offset: `${fade}%`, opacity: 1 },
      { offset: "100%", opacity: 1 },
    ];
  }

  return [
    { offset: "0%", opacity: 1 },
    { offset: `${innerEnd}%`, opacity: 1 },
    { offset: "100%", opacity: 0 },
  ];
}

function TooltipIndicatorInner({
  x,
  height,
  width = "line",
  span,
  columnWidth,
  colorEdge = chartCssVars.crosshair,
  colorMid = chartCssVars.crosshair,
  fadeEdges = "both",
  fadeLength = 10,
  animate = true,
  gradientId = "tooltip-indicator-gradient",
  springConfig,
  strokeDasharray,
}: TooltipIndicatorProps) {
  const { tooltipSpring } = useChartConfig();
  const effectiveSpring = springConfig ?? tooltipSpring;

  const pixelWidth =
    span !== undefined && columnWidth !== undefined
      ? span * columnWidth
      : resolveWidth(width);

  const rectX = x - pixelWidth / 2;
  const lineX = x;
  const animatedX = useSpring(rectX, effectiveSpring);
  const animatedLineX = useSpring(lineX, effectiveSpring);

  if (animate) {
    animatedX.set(rectX);
    animatedLineX.set(lineX);
  }

  useEffect(() => {
    animatedX.set(rectX);
    animatedLineX.set(lineX);
  }, [animatedLineX, animatedX, lineX, rectX]);

  const indicatorFill = colorMid || colorEdge;
  const fadeSides = resolveVerticalFadeSides(fadeEdges);
  const dashed = Boolean(strokeDasharray);

  if (dashed) {
    const strokeWidth = Math.max(1, pixelWidth);

    return animate ? (
      <motion.line
        stroke={indicatorFill}
        strokeDasharray={strokeDasharray}
        strokeWidth={strokeWidth}
        x1={animatedLineX}
        x2={animatedLineX}
        y1={0}
        y2={height}
      />
    ) : (
      <line
        stroke={indicatorFill}
        strokeDasharray={strokeDasharray}
        strokeWidth={strokeWidth}
        x1={lineX}
        x2={lineX}
        y1={0}
        y2={height}
      />
    );
  }

  if (!fadeSides.any) {
    return animate ? (
      <motion.rect
        fill={indicatorFill}
        height={height}
        width={pixelWidth}
        x={animatedX}
        y={0}
      />
    ) : (
      <rect
        fill={indicatorFill}
        height={height}
        width={pixelWidth}
        x={rectX}
        y={0}
      />
    );
  }

  const fadeStops = indicatorFadeGradientStops(fadeSides, fadeLength);

  return (
    <g>
      <defs>
        <linearGradient id={gradientId} x1="0%" x2="0%" y1="0%" y2="100%">
          {fadeStops.map((stop) => (
            <stop
              key={stop.offset}
              offset={stop.offset}
              stopColor={indicatorFill}
              stopOpacity={stop.opacity}
            />
          ))}
        </linearGradient>
      </defs>
      {animate ? (
        <motion.rect
          fill={`url(#${gradientId})`}
          height={height}
          width={pixelWidth}
          x={animatedX}
          y={0}
        />
      ) : (
        <rect
          fill={`url(#${gradientId})`}
          height={height}
          width={pixelWidth}
          x={rectX}
          y={0}
        />
      )}
    </g>
  );
}

// WARNING: mount the inner component only while visible, or its spring starts at 0 instead of the cursor.
export function TooltipIndicator(props: TooltipIndicatorProps) {
  if (!props.visible) {
    return null;
  }

  return <TooltipIndicatorInner {...props} />;
}

TooltipIndicator.displayName = "TooltipIndicator";

export type IndicatorFadeEdges = "both" | "none" | "top" | "bottom";

interface VerticalFadeSides {
  any: boolean;
  bottom: boolean;
  top: boolean;
}

"use client";

import type { PatternPresetId } from "../chart-patterns/pattern-preset";
import type { CategorySlots } from "./use-category-slots";

import { useId, useMemo } from "react";

import { AnnotationLayer } from "../chart-core/annotation-layer";
import { useChartStable } from "../chart-core/chart-context";
import { renderPatternPreset } from "../chart-patterns/pattern-preset";
import { firstIndexOnOrAfter, toValidDate } from "./date-ranges";
import { useCategorySlots } from "./use-category-slots";

export type DeadlineFillType = "pattern" | "solid" | "gradient" | "none";

export type DeadlineDate = Date | number | string;

export interface DeadlineProps {
  /** Class on the root `<g>` */
  className?: string;
  /** Line and fill colour. @default var(--color-destructive-foreground) */
  color?: string;
  /** Date of the marker line (left edge of the region). */
  date: DeadlineDate;
  /**
   * Band (bar chart) scales only — data key holding each row's date. Defaults
   * to the first field holding a `Date` or `"YYYY-MM-DD"` string.
   */
  dateKey?: string;
  /** Where the region ends. Defaults to the right edge of the plot. */
  endDate?: DeadlineDate;
  /** Fade the region out towards its right edge. @default true */
  fade?: boolean;
  /** Fraction (0–1) of the region, measured from the right, that fades. @default 0.5 */
  fadeLength?: number;
  /** Region fill opacity. @default 0.6 (pattern), 0.12 (solid), 0.25 (gradient) */
  fillOpacity?: number;
  /** Region fill: diagonal stripes, solid, gradient, or `"none"` to draw only the line. @default "pattern" */
  fillType?: DeadlineFillType;
  /** `gradient` only — opacity at the region's right edge. @default 0 */
  gradientToOpacity?: number;
  /** Text drawn beside the marker line. */
  label?: string;
  /** Label colour @default color */
  labelColor?: string;
  /** Label placement @default "top" */
  labelPosition?: "top" | "bottom";
  /** Pattern preset when `fillType` is `"pattern"`. @default "diagonal" */
  pattern?: PatternPresetId;
  /** Pattern tile scale @default 1.5 */
  patternScale?: number;
  /** Stripe width @default 1 */
  patternStrokeWidth?: number;
  /** Draw the vertical marker line. @default true */
  showLine?: boolean;
  /** Line colour. @default color */
  stroke?: string;
  /** Line dash pattern. Omit for a solid line. */
  strokeDasharray?: string;
  /** Line opacity @default 1 */
  strokeOpacity?: number;
  /** Line width @default 1 */
  strokeWidth?: number;
}

const DEFAULT_COLOR = "var(--color-destructive-foreground)";
const LABEL_INSET = 6;
const LABEL_FLIP_WIDTH = 96;

function defaultFillOpacity(fillType: DeadlineFillType) {
  if (fillType === "pattern") {
    return 0.6;
  }

  if (fillType === "gradient") {
    return 0.25;
  }

  return 0.12;
}

interface DeadlineRegion {
  x0: number;
  x1: number;
}

function resolveDeadlineRegion(
  startTime: number | undefined,
  endTime: number | undefined,
  {
    innerWidth,
    slots,
    isBandScale,
    xScale,
  }: {
    innerWidth: number;
    slots: CategorySlots | null;
    isBandScale: boolean;
    xScale: (value: Date) => number;
  }
) {
  if (startTime === undefined) {
    return null;
  }

  if (slots) {
    if (slots.axis !== "x") {
      return null;
    }

    const startIndex = firstIndexOnOrAfter(slots.dates, new Date(startTime));

    if (startIndex < 0) {
      return null;
    }

    const endIndex =
      endTime === undefined
        ? -1
        : firstIndexOnOrAfter(slots.dates, new Date(endTime));

    return {
      x0: slots.slotStart(startIndex),
      x1: endIndex < 0 ? innerWidth : slots.slotStart(endIndex),
    };
  }

  if (isBandScale) {
    return null;
  }

  return {
    x0: xScale(new Date(startTime)),
    x1: endTime === undefined ? innerWidth : xScale(new Date(endTime)),
  };
}

interface DeadlineRegionFillProps extends Pick<
  DeadlineProps,
  | "fade"
  | "fadeLength"
  | "fillOpacity"
  | "gradientToOpacity"
  | "pattern"
  | "patternScale"
  | "patternStrokeWidth"
> {
  clipX0: number;
  clipX1: number;
  color: string;
  fillType: DeadlineFillType;
  region: DeadlineRegion;
}

function DeadlineRegionFill({
  clipX0,
  clipX1,
  color,
  fade = true,
  fadeLength = 0.5,
  fillType,
  fillOpacity: opacity = defaultFillOpacity(fillType),
  gradientToOpacity = 0,
  pattern = "diagonal",
  patternScale = 1.5,
  patternStrokeWidth = 1,
  region,
}: DeadlineRegionFillProps) {
  const { innerHeight } = useChartStable();
  const uid = useId().replaceAll(":", "");
  const patternId = `chart-deadline-pattern-${uid}`;
  const usesPattern = fillType === "pattern" && pattern !== "none";

  const patternNode = useMemo(
    () =>
      usesPattern
        ? renderPatternPreset(pattern, patternId, {
            color,
            scale: patternScale,
            strokeWidth: patternStrokeWidth,
          })
        : null,
    [usesPattern, pattern, patternId, color, patternScale, patternStrokeWidth]
  );

  const fadeMaskId = `chart-deadline-fade-${uid}`;
  const fillGradientId = `chart-deadline-fill-${uid}`;
  const fadeStart = 1 - Math.min(1, Math.max(0, fadeLength));
  const useFade = fade && fadeLength > 0;
  const hasPattern = Boolean(patternNode);
  let regionFill = color;

  if (fillType === "gradient") {
    regionFill = `url(#${fillGradientId})`;
  } else if (hasPattern) {
    regionFill = `url(#${patternId})`;
  }

  const gradientAttrs = {
    gradientUnits: "userSpaceOnUse" as const,
    x1: region.x0,
    x2: region.x1,
    y1: 0,
    y2: 0,
  };

  return (
    <>
      <defs>
        {useFade ? (
          <>
            <linearGradient id={`${fadeMaskId}-gradient`} {...gradientAttrs}>
              <stop offset={0} stopColor="var(--color-white)" stopOpacity={1} />
              <stop
                offset={fadeStart}
                stopColor="var(--color-white)"
                stopOpacity={1}
              />
              <stop offset={1} stopColor="var(--color-white)" stopOpacity={0} />
            </linearGradient>
            <mask id={fadeMaskId}>
              <rect
                fill={`url(#${fadeMaskId}-gradient)`}
                height={innerHeight}
                width={clipX1 - clipX0}
                x={clipX0}
                y={0}
              />
            </mask>
          </>
        ) : null}
        {fillType === "gradient" ? (
          <linearGradient id={fillGradientId} {...gradientAttrs}>
            <stop offset={0} stopColor={color} stopOpacity={1} />
            <stop
              offset={1}
              stopColor={color}
              stopOpacity={opacity > 0 ? gradientToOpacity / opacity : 0}
            />
          </linearGradient>
        ) : null}
      </defs>
      {patternNode}
      <rect
        fill={regionFill}
        height={innerHeight}
        mask={useFade ? `url(#${fadeMaskId})` : undefined}
        opacity={opacity}
        width={clipX1 - clipX0}
        x={clipX0}
        y={0}
      />
    </>
  );
}

function DeadlineMarkerLine({
  color,
  label,
  labelColor = color,
  labelPosition = "top",
  stroke = color,
  strokeDasharray,
  strokeOpacity = 1,
  strokeWidth = 1,
  x,
}: Pick<
  DeadlineProps,
  | "label"
  | "labelColor"
  | "labelPosition"
  | "stroke"
  | "strokeDasharray"
  | "strokeOpacity"
  | "strokeWidth"
> & { color: string; x: number }) {
  const { innerHeight, innerWidth } = useChartStable();
  const labelFlipped = x > innerWidth - LABEL_FLIP_WIDTH;
  const bottom = labelPosition === "bottom";

  return (
    <>
      <line
        stroke={stroke}
        strokeDasharray={strokeDasharray}
        strokeOpacity={strokeOpacity}
        strokeWidth={strokeWidth}
        x1={x}
        x2={x}
        y1={0}
        y2={innerHeight}
      />
      {label !== undefined && label !== "" ? (
        <text
          dominantBaseline={bottom ? "auto" : "hanging"}
          fill={labelColor}
          fontSize={11}
          fontWeight={500}
          textAnchor={labelFlipped ? "end" : "start"}
          x={labelFlipped ? x - LABEL_INSET : x + LABEL_INSET}
          y={bottom ? innerHeight - LABEL_INSET : LABEL_INSET}
        >
          {label}
        </text>
      ) : null}
    </>
  );
}

function useDeadlineRegion({
  date,
  dateKey,
  endDate,
}: Pick<DeadlineProps, "date" | "dateKey" | "endDate">) {
  const { barScale, innerHeight, innerWidth, xScale } = useChartStable();
  const slots = useCategorySlots(dateKey);
  const isBandScale = barScale !== undefined;
  const startTime = toValidDate(date)?.getTime();

  const endTime =
    endDate === undefined ? undefined : toValidDate(endDate)?.getTime();

  return useMemo(
    () =>
      innerWidth > 0 && innerHeight > 0
        ? resolveDeadlineRegion(startTime, endTime, {
            innerWidth,
            isBandScale,
            slots,
            xScale,
          })
        : null,
    [startTime, endTime, innerWidth, innerHeight, slots, isBandScale, xScale]
  );
}

/**
 * Due-date / point-of-no-return marker: a vertical line at `date` with a
 * region extending right (to `endDate` or the plot edge) that fades out.
 * Works on time scales (line / area / composed) and vertical bar charts.
 */
export function Deadline({
  className,
  color = DEFAULT_COLOR,
  date,
  dateKey,
  endDate,
  fade,
  fadeLength,
  fillOpacity,
  fillType = "pattern",
  gradientToOpacity,
  label,
  labelColor,
  labelPosition,
  pattern,
  patternScale,
  patternStrokeWidth,
  showLine = true,
  stroke,
  strokeDasharray,
  strokeOpacity,
  strokeWidth,
}: DeadlineProps) {
  const { innerWidth } = useChartStable();
  const region = useDeadlineRegion({ date, dateKey, endDate });

  if (!region || region.x1 <= region.x0) {
    return null;
  }

  const { x0 } = region;
  const clipX0 = Math.max(0, x0);
  const clipX1 = Math.min(innerWidth, region.x1);
  const lineVisible = showLine && x0 >= 0 && x0 <= innerWidth;
  const hasFill = fillType !== "none" && clipX1 > clipX0;

  if (!(lineVisible || hasFill)) {
    return null;
  }

  return (
    <AnnotationLayer className={className} slot="chart-deadline">
      {hasFill ? (
        <DeadlineRegionFill
          clipX0={clipX0}
          clipX1={clipX1}
          color={color}
          fade={fade}
          fadeLength={fadeLength}
          fillOpacity={fillOpacity}
          fillType={fillType}
          gradientToOpacity={gradientToOpacity}
          pattern={pattern}
          patternScale={patternScale}
          patternStrokeWidth={patternStrokeWidth}
          region={region}
        />
      ) : null}
      {lineVisible ? (
        <DeadlineMarkerLine
          color={color}
          label={label}
          labelColor={labelColor}
          labelPosition={labelPosition}
          stroke={stroke}
          strokeDasharray={strokeDasharray}
          strokeOpacity={strokeOpacity}
          strokeWidth={strokeWidth}
          x={x0}
        />
      ) : null}
    </AnnotationLayer>
  );
}

Deadline.displayName = "Deadline";

"use client";

import type { ScaleTime } from "d3-scale";
import type { PatternPresetId } from "../chart-patterns/pattern-preset";
import type { DateRangeAlign } from "./date-ranges";
import type { CategorySlots } from "./use-category-slots";

import { useId, useMemo } from "react";

import { AnnotationLayer } from "../chart-core/annotation-layer";
import { chartCssVars, useChartStable } from "../chart-core/chart-context";
import { renderPatternPreset } from "../chart-patterns/pattern-preset";
import {
  computeWeekendIndexRuns,
  computeWeekendRanges,
  DEFAULT_WEEKEND_DAYS,
} from "./date-ranges";
import { useCategorySlots } from "./use-category-slots";

export type WeekendsFillType = "pattern" | "solid";

export interface WeekendsProps {
  /**
   * `"calendar"` shades midnight → midnight; `"centered"` shifts half a day so
   * daily points / columns sit mid-band. `"auto"` picks `"centered"` when the
   * chart has `SeriesBar` columns anchored at midnight. Band (bar) scales
   * always shade whole columns.
   * @default "auto"
   */
  align?: "auto" | DateRangeAlign;
  /** Class on the root `<g>` */
  className?: string;
  /**
   * Band (bar chart) scales only — data key holding each row's date. Defaults
   * to the first field holding a `Date` or `"YYYY-MM-DD"` string.
   */
  dateKey?: string;
  /** Band / stripe colour. @default var(--color-foreground-muted) */
  fill?: string;
  /** Shading opacity. @default 0.45 (pattern), 0.08 (solid) */
  fillOpacity?: number;
  /** Shading fill: diagonal stripes or solid. @default "pattern" */
  fillType?: WeekendsFillType;
  /** Skip rendering when one day is narrower than this many pixels. @default 2 */
  minDayWidth?: number;
  /** Pattern preset when `fillType` is `"pattern"`. @default "diagonal" */
  pattern?: PatternPresetId;
  /** Pattern tile scale @default 1.5 */
  patternScale?: number;
  /** Stripe width @default 1 */
  patternStrokeWidth?: number;
  /** Use UTC day boundaries instead of local time. @default false */
  utc?: boolean;
  /**
   * Days that count as weekend, as `Date#getDay()` numbers (0 = Sunday).
   * Use `[5, 6]` for Fri–Sat locales.
   * @default [6, 0]
   */
  weekendDays?: readonly number[];
}

interface WeekendRect {
  height: number;
  width: number;
  x: number;
  y: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function resolveAutoAlign(
  hasColumns: boolean,
  firstX: Date | undefined,
  utc: boolean
) {
  if (!(hasColumns && firstX) || Number.isNaN(firstX.getTime())) {
    return "calendar";
  }

  const hours = utc ? firstX.getUTCHours() : firstX.getHours();
  const minutes = utc ? firstX.getUTCMinutes() : firstX.getMinutes();

  return hours === 0 && minutes === 0 ? "centered" : "calendar";
}

interface PlotSize {
  innerHeight: number;
  innerWidth: number;
}

function bandScaleWeekendRects(
  slots: CategorySlots,
  weekendDays: number[],
  utc: boolean,
  minDayWidth: number,
  { innerWidth, innerHeight }: PlotSize
) {
  if (slots.step < minDayWidth) {
    return [];
  }

  const extent = slots.axis === "x" ? innerWidth : innerHeight;

  return computeWeekendIndexRuns(slots.dates, { utc, weekendDays }).flatMap(
    ([first, last]) => {
      const start = Math.max(0, slots.slotStart(first));
      const end = Math.min(extent, slots.slotStart(last) + slots.step);

      if (end <= start) {
        return [];
      }

      return slots.axis === "x"
        ? [{ height: innerHeight, width: end - start, x: start, y: 0 }]
        : [{ height: end - start, width: innerWidth, x: 0, y: start }];
    }
  );
}

function timeScaleWeekendRects(
  xScale: ScaleTime<number, number>,
  weekendDays: number[],
  utc: boolean,
  align: DateRangeAlign,
  minDayWidth: number,
  { innerWidth, innerHeight }: PlotSize
) {
  const [d0, d1] = xScale.domain();

  if (!(d0 && d1)) {
    return [];
  }

  const spanMs = Math.abs(d1.getTime() - d0.getTime());

  if (spanMs <= 0 || (innerWidth * DAY_MS) / spanMs < minDayWidth) {
    return [];
  }

  return computeWeekendRanges(d0, d1, { align, utc, weekendDays }).flatMap(
    ({ start, end }) => {
      const a = xScale(start);
      const b = xScale(end);
      const x0 = Math.max(0, Math.min(a, b));
      const x1 = Math.min(innerWidth, Math.max(a, b));

      return x1 > x0
        ? [{ height: innerHeight, width: x1 - x0, x: x0, y: 0 }]
        : [];
    }
  );
}

/**
 * Shades weekend spans behind the series on date x axes — time scales
 * (line / area / composed) and band scales (bar columns). Only visible spans
 * render, so brush zoom and long ranges stay cheap.
 */
export function Weekends({
  weekendDays = DEFAULT_WEEKEND_DAYS,
  fillType = "pattern",
  fill = chartCssVars.foregroundMuted,
  fillOpacity,
  pattern = "diagonal",
  patternScale = 1.5,
  patternStrokeWidth = 1,
  align = "auto",
  utc = false,
  minDayWidth = 2,
  dateKey,
  className,
}: WeekendsProps) {
  const {
    innerWidth,
    innerHeight,
    xScale,
    barScale,
    composedBarDataKeys,
    data,
    xAccessor,
  } = useChartStable();

  const slots = useCategorySlots(dateKey);
  const patternId = `chart-weekends-pattern-${useId().replaceAll(":", "")}`;

  const [firstRow] = data;

  const resolvedAlign: DateRangeAlign =
    align === "auto"
      ? resolveAutoAlign(
          (composedBarDataKeys?.length ?? 0) > 0,
          firstRow && !barScale ? xAccessor(firstRow) : undefined,
          utc
        )
      : align;

  const weekendKey = weekendDays.join(",");

  const rects = useMemo<WeekendRect[]>(() => {
    const days = weekendKey ? weekendKey.split(",").map(Number) : [];

    if (innerWidth <= 0 || innerHeight <= 0) {
      return [];
    }

    if (slots) {
      return bandScaleWeekendRects(slots, days, utc, minDayWidth, {
        innerHeight,
        innerWidth,
      });
    }

    if (barScale) {
      return [];
    }

    return timeScaleWeekendRects(
      xScale,
      days,
      utc,
      resolvedAlign,
      minDayWidth,
      {
        innerHeight,
        innerWidth,
      }
    );
  }, [
    weekendKey,
    innerWidth,
    innerHeight,
    slots,
    barScale,
    xScale,
    utc,
    resolvedAlign,
    minDayWidth,
  ]);

  const usesPattern = fillType === "pattern" && pattern !== "none";

  const patternNode = useMemo(
    () =>
      usesPattern
        ? renderPatternPreset(pattern, patternId, {
            color: fill,
            scale: patternScale,
            strokeWidth: patternStrokeWidth,
          })
        : null,
    [usesPattern, pattern, patternId, fill, patternScale, patternStrokeWidth]
  );

  if (rects.length === 0) {
    return null;
  }

  const opacity = fillOpacity ?? (usesPattern ? 0.45 : 0.08);
  const rectFill = patternNode ? `url(#${patternId})` : fill;

  return (
    <AnnotationLayer className={className} slot="chart-weekends">
      {patternNode}
      <g fill={rectFill} opacity={opacity}>
        {rects.map((rect) => (
          <rect
            height={rect.height}
            key={`${rect.x}:${rect.y}`}
            width={rect.width}
            x={rect.x}
            y={rect.y}
          />
        ))}
      </g>
    </AnnotationLayer>
  );
}

Weekends.displayName = "Weekends";

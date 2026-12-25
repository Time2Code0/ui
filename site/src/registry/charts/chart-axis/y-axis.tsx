"use client";

import type { YAxisOrientation } from "../chart-core/y-axis-scales";

import { memo, useMemo } from "react";
import { createPortal } from "react-dom";

import { cn } from "cn";

import {
  useChartPortalContainer,
  useChartStable,
  useYScale,
} from "../chart-core/chart-context";
import {
  DEFAULT_Y_DOMAIN_TWEEN_MS,
  LINE_LOADING_PULSE_EASE,
} from "../chart-core/chart-phase";
import { normalizeYAxisId, readYDomain } from "../chart-core/y-axis-scales";
import { resolveReferenceDataRange } from "../chart-reference-area/reference-area";

const Y_AXIS_POSITION_TWEEN_MS = DEFAULT_Y_DOMAIN_TWEEN_MS;

export interface YAxisProps {
  /** Format large numbers (e.g. 1000 as "1k"). @default true */
  formatLargeNumbers?: boolean;
  /** Custom formatter for tick labels (e.g. USD). Overrides formatLargeNumbers when set. */
  formatValue?: (value: number) => string;
  /**
   * Approximate tick count hint for `scale.ticks()` (d3). Actual label count may differ.
   * Clamped to {@link Y_AXIS_MIN_TICK_COUNT}–{@link Y_AXIS_MAX_TICK_COUNT}.
   * @default 5
   */
  numTicks?: number;
  /** Which side of the chart to render labels. @default "left" */
  orientation?: YAxisOrientation;
  /** Scale group id (Recharts `yAxisId`). @default "left" */
  yAxisId?: string | number;
}

function formatLabel(
  value: number,
  formatLargeNumbers: boolean,
  formatValue?: (value: number) => string
) {
  if (formatValue) {
    return formatValue(value);
  }

  if (formatLargeNumbers && value >= 1000) {
    return `${(value / 1000).toFixed(0)}k`;
  }

  return String(value);
}

function resolveTickLabelColor(
  tickY: number,
  axisId: string,
  yScale: ReturnType<typeof useYScale>,
  referenceAreas: ReturnType<typeof useChartStable>["referenceAreas"]
) {
  for (const area of referenceAreas) {
    if (area.axisLabelColor === undefined || area.axisLabelColor === "") {
      continue;
    }

    if (normalizeYAxisId(area.yAxisId) !== axisId) {
      continue;
    }

    const [low, high] = resolveReferenceDataRange(
      area.y1,
      area.y2,
      readYDomain(yScale)
    );

    const topPixel = yScale(high) ?? 0;
    const bottomPixel = yScale(low) ?? 0;
    const bandTop = Math.min(topPixel, bottomPixel);
    const bandBottom = Math.max(topPixel, bottomPixel);

    if (tickY >= bandTop && tickY <= bandBottom) {
      return area.axisLabelColor;
    }
  }

  return null;
}

const Y_AXIS_DEFAULT_TICK_COUNT = 5;

const Y_AXIS_MIN_TICK_COUNT = 1;

const Y_AXIS_MAX_TICK_COUNT = 10;

function resolveYAxisTickCount(numTicks?: number) {
  if (numTicks === undefined || !Number.isFinite(numTicks)) {
    return Y_AXIS_DEFAULT_TICK_COUNT;
  }

  const rounded = Math.round(numTicks);

  if (rounded < Y_AXIS_MIN_TICK_COUNT) {
    return Y_AXIS_MIN_TICK_COUNT;
  }

  if (rounded > Y_AXIS_MAX_TICK_COUNT) {
    return Y_AXIS_MAX_TICK_COUNT;
  }

  return rounded;
}

const YAxisInner = memo(
  ({
    yAxisId,
    orientation = "left",
    numTicks = Y_AXIS_DEFAULT_TICK_COUNT,
    formatLargeNumbers = true,
    formatValue,
    container,
  }: YAxisProps & { container: HTMLDivElement }) => {
    const { margin, referenceAreas } = useChartStable();
    const yScale = useYScale(yAxisId);
    const isLeft = orientation === "left";
    const axisId = normalizeYAxisId(yAxisId);

    const ticks = useMemo(() => {
      const tickValues = yScale.ticks(resolveYAxisTickCount(numTicks));

      return tickValues.map((value) => {
        const y = (yScale(value) ?? 0) + margin.top;

        return {
          label: formatLabel(value, formatLargeNumbers, formatValue),
          labelColor: resolveTickLabelColor(
            y - margin.top,
            axisId,
            yScale,
            referenceAreas
          ),
          value,
          y,
        };
      });
    }, [
      yScale,
      margin.top,
      numTicks,
      formatLargeNumbers,
      formatValue,
      axisId,
      referenceAreas,
    ]);

    const axisStyle: React.CSSProperties &
      Record<`--${string}`, string | number> = {
      "--chart-width": `${isLeft ? margin.left : margin.right}px`,
    };

    return createPortal(
      <div className="pointer-events-none absolute inset-0">
        <div
          className={cn(
            "absolute top-0 bottom-0 w-(--chart-width)",
            isLeft ? "left-0" : "right-0"
          )}
          style={axisStyle}
        >
          {ticks.map((tick) => {
            const labelColor = tick.labelColor ?? "";
            const hasLabelColor = labelColor !== "";

            const tickStyle: React.CSSProperties &
              Record<`--${string}`, string | number> = {
              "--chart-label-color": hasLabelColor ? labelColor : "initial",
              "--chart-top": `${tick.y}px`,
              "--chart-tween-duration": `${Y_AXIS_POSITION_TWEEN_MS}ms`,
              "--chart-tween-ease": `cubic-bezier(${LINE_LOADING_PULSE_EASE.join(", ")})`,
              "--chart-tween-property": "top",
            };

            return (
              <div
                className={cn(
                  "absolute top-(--chart-top) flex -translate-y-1/2 items-center transition-(--chart-tween-property) duration-(--chart-tween-duration) ease-(--chart-tween-ease)",
                  isLeft
                    ? "right-0 justify-end pe-2"
                    : "left-0 justify-start ps-2"
                )}
                key={tick.value}
                style={tickStyle}
              >
                <span
                  className={cn(
                    "text-xs",
                    hasLabelColor
                      ? "text-(--chart-label-color)"
                      : "text-foreground-muted"
                  )}
                >
                  {tick.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>,
      container
    );
  }
);

YAxisInner.displayName = "YAxisInner";

export function YAxis(props: YAxisProps) {
  const { containerRef } = useChartStable();

  const container = useChartPortalContainer(containerRef);

  if (!container) {
    return null;
  }

  return <YAxisInner {...props} container={container} />;
}

YAxis.displayName = "YAxis";

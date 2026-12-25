"use client";

import type {
  HeatmapYAxisLabelFormat,
  HeatmapYAxisTickFilter,
} from "./heatmap-utils";

import { memo, useMemo } from "react";
import { createPortal } from "react-dom";

import { cn } from "cn";

import { useChartPortalContainer } from "../chart-core/chart-context";
import { useHeatmap } from "./heatmap-context";
import {
  formatHeatmapYAxisLabel,
  getHeatmapDayLabels,
  resolveHeatmapRowOpacity,
  shouldShowHeatmapYAxisTick,
} from "./heatmap-utils";

export interface HeatmapYAxisProps {
  /** Additional class name for labels */
  className?: string;
  /** Label format — `"initial"` shows the first letter only (Mon → M). @default "full" */
  labelFormat?: HeatmapYAxisLabelFormat;
  /** Per-row label opacity — mirrors {@link HeatmapCells} `rowOpacity`. */
  rowOpacity?: number | readonly number[];
  /** Which row ticks to display (`"odd"` = Mon / Wed / Fri). @default "odd" */
  tickFilter?: HeatmapYAxisTickFilter;
}

export const HeatmapYAxis = memo(
  ({
    className,
    tickFilter = "odd",
    labelFormat = "full",
    rowOpacity,
  }: HeatmapYAxisProps) => {
    const { containerRef, margin, binHeight, gap, yScale, weekStartDay } =
      useHeatmap();

    const labels = useMemo(
      () =>
        getHeatmapDayLabels(weekStartDay)
          .map((label, row) => ({
            label: formatHeatmapYAxisLabel(label, labelFormat),
            row,
            y: margin.top + yScale(row) + (binHeight - gap) / 2,
          }))
          .filter((tick) => shouldShowHeatmapYAxisTick(tick.row, tickFilter)),
      [
        binHeight,
        gap,
        labelFormat,
        margin.top,
        tickFilter,
        weekStartDay,
        yScale,
      ]
    );

    const container = useChartPortalContainer(containerRef);

    if (!container) {
      return null;
    }

    return createPortal(
      labels.map((tick) => {
        const boxStyle: React.CSSProperties &
          Record<`--${string}`, string | number> = {
          "--chart-top": `${tick.y}px`,
          "--chart-width": `${Math.max(margin.left - 12, 0)}px`,
        };

        const opacityStyle: React.CSSProperties &
          Record<`--${string}`, string | number> = {
          "--chart-opacity": resolveHeatmapRowOpacity(tick.row, rowOpacity),
        };

        return (
          <div
            className="pointer-events-none absolute top-(--chart-top) left-1 flex w-(--chart-width) -translate-y-1/2 items-center justify-end"
            key={tick.row}
            style={boxStyle}
          >
            <span
              className={cn(
                "text-xs whitespace-nowrap text-foreground-muted opacity-(--chart-opacity)",
                className
              )}
              style={opacityStyle}
            >
              {tick.label}
            </span>
          </div>
        );
      }),
      container
    );
  }
);

HeatmapYAxis.displayName = "HeatmapYAxis";

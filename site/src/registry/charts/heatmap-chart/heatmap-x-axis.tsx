"use client";

import { memo, useMemo } from "react";
import { createPortal } from "react-dom";

import { cn } from "cn";

import { useChartPortalContainer } from "../chart-core/chart-context";
import { useHeatmap } from "./heatmap-context";
import { getHeatmapColumnMonthAnchor } from "./heatmap-utils";

export interface HeatmapXAxisProps {
  /** Additional class name for labels */
  className?: string;
}

const monthFmt = new Intl.DateTimeFormat("en-US", { month: "short" });

export const HeatmapXAxis = memo(({ className }: HeatmapXAxisProps) => {
  const { containerRef, data, margin, xScale } = useHeatmap();

  const labels = useMemo(() => {
    const ticks: { label: string; x: number; key: string }[] = [];
    let lastMonthKey = "";

    for (let columnIndex = 0; columnIndex < data.length; columnIndex += 1) {
      const column = data[columnIndex];

      if (!column) {
        continue;
      }

      const monthAnchor = getHeatmapColumnMonthAnchor(column);

      if (!monthAnchor) {
        continue;
      }

      const monthKey = `${monthAnchor.getFullYear()}-${monthAnchor.getMonth()}`;

      if (monthKey === lastMonthKey) {
        continue;
      }

      ticks.push({
        key: monthKey,
        label: monthFmt.format(monthAnchor),
        x: margin.left + xScale(columnIndex),
      });
      lastMonthKey = monthKey;
    }

    return ticks;
  }, [data, margin.left, xScale]);

  const container = useChartPortalContainer(containerRef);

  if (!container) {
    return null;
  }

  return createPortal(
    labels.map((tick) => {
      const positionStyle: React.CSSProperties &
        Record<`--${string}`, string | number> = {
        "--chart-left": `${tick.x}px`,
      };

      return (
        <div
          className="pointer-events-none absolute top-0 left-(--chart-left) flex w-0 justify-start"
          key={tick.key}
          style={positionStyle}
        >
          <span
            className={cn(
              "text-xs whitespace-nowrap text-foreground-muted",
              className
            )}
          >
            {tick.label}
          </span>
        </div>
      );
    }),
    container
  );
});

HeatmapXAxis.displayName = "HeatmapXAxis";

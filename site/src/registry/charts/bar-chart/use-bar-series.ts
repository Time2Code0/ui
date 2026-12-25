"use client";

import { useChart, useYScale } from "../chart-core/chart-context";
import { useChartLegendHover } from "../chart-core/legend-hover";

/** Position, size and scale of a bar series among its siblings. */
export function useBarSeries({
  bandWidth,
  dataKey,
  groupGap,
  yAxisId,
}: {
  bandWidth: number;
  dataKey: string;
  groupGap: number;
  yAxisId?: string | number;
}) {
  const { lines, stacked } = useChart();
  const { hoveredIndex } = useChartLegendHover();

  const seriesIndex = Math.max(
    0,
    lines.findIndex((line) => line.dataKey === dataKey)
  );

  const valueScale = useYScale(yAxisId ?? lines[seriesIndex]?.yAxisId);
  const seriesCount = lines.length;
  let barWidth = 0;

  if (stacked === true && seriesCount > 0) {
    barWidth = bandWidth;
  } else if (bandWidth && seriesCount > 0) {
    barWidth = (bandWidth - groupGap * (seriesCount - 1)) / seriesCount;
  }

  return {
    barWidth,
    isLegendDimmed: hoveredIndex !== null && hoveredIndex !== seriesIndex,
    seriesCount,
    seriesIndex,
    valueScale,
  };
}

"use client";

import type { Margin } from "../chart-core/chart-context";
import type { ChartDatum } from "../chart-utils/chart-data";

import { BarChart } from "./bar-chart";

const EMPTY_DATA: ChartDatum[] = [];

export interface BarChartLoadingProps {
  /** Aspect ratio as "width / height". @default "2 / 1" */
  aspectRatio?: string;
  /** Additional class name for the container. */
  className?: string;
  /** Fill color for the loading skeleton. Defaults to the chart foreground. */
  loadingFill?: string;
  /** Chart margins. */
  margin?: Partial<Margin>;
}

/**
 * Turnkey loading skeleton for bar charts, a thin shortcut for
 * `<BarChart status="loading" />`. Renders shimmer-swept placeholder bars while
 * data is fetching; swap in a real `<BarChart>` once it resolves.
 */
export function BarChartLoading({
  margin,
  aspectRatio = "2 / 1",
  className = "",
  loadingFill,
}: BarChartLoadingProps) {
  return (
    <BarChart
      aspectRatio={aspectRatio}
      className={className}
      data={EMPTY_DATA}
      loadingFill={loadingFill}
      margin={margin}
      status="loading"
    />
  );
}

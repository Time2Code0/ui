"use client";

import type { ReactElement, ReactNode } from "react";
import type { LineConfig } from "../chart-core/chart-context";
import type { TimeSeriesChartProps } from "../time-series-chart/time-series-chart";
import type { LineProps } from "./line";

import { useMemo } from "react";

import {
  getChartChildName,
  walkChartChildren,
} from "../chart-utils/chart-children";
import { isString } from "../chart-utils/type-guards";
import { TimeSeriesChart } from "../time-series-chart/time-series-chart";
import { Line } from "./line";

export type LineChartProps = TimeSeriesChartProps;

const LINE_DOMAIN_EXCLUDED_NAMES = new Set([
  "ProfitLossLine",
  "LineSeriesTerminalMarker",
  "Area",
  "SeriesBar",
  "Scatter",
  "Candlestick",
  "Bar",
  "PatternArea",
  "Band",
  "TrendLine",
]);

function registersLineDomain(child: ReactElement) {
  const componentName = getChartChildName(child);

  if (componentName === "Line" || child.type === Line) {
    return true;
  }

  return !LINE_DOMAIN_EXCLUDED_NAMES.has(componentName);
}

function extractLineConfigs(children: ReactNode) {
  const configs: LineConfig[] = [];
  walkChartChildren<Partial<LineProps>>(children, (child) => {
    const { props } = child;

    if (!(
      isString(props.dataKey) &&
      props.dataKey !== "" &&
      registersLineDomain(child)
    )) {
      return false;
    }

    configs.push({
      dataKey: props.dataKey,
      stroke: props.stroke ?? "var(--color-chart-1)",
      strokeWidth: props.strokeWidth ?? 2.5,
      yAxisId: props.yAxisId,
    });

    return true;
  });

  return configs;
}

export function LineChart(props: LineChartProps) {
  const lines = useMemo(
    () => extractLineConfigs(props.children),
    [props.children]
  );

  return (
    <TimeSeriesChart {...props} clipPathId="chart-grow-clip" lines={lines} />
  );
}

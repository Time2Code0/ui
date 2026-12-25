"use client";

import type { ReactElement, ReactNode } from "react";
import type { AreaProps } from "../area-chart/area";
import type { LineConfig } from "../chart-core/chart-context";
import type { ChartDatum } from "../chart-utils/chart-data";
import type { LineProps } from "../line-chart/line";
import type { TimeSeriesChartProps } from "../time-series-chart/time-series-chart";
import type { SeriesBarProps } from "./series-bar";

import { isValidElement, useMemo } from "react";

import { Area } from "../area-chart/area";
import { getChartChildName, toChildList } from "../chart-utils/chart-children";
import { toChartData } from "../chart-utils/chart-data";
import { isNumber } from "../chart-utils/type-guards";
import { Line } from "../line-chart/line";
import { computeStackOffsets } from "../series-bar-layout/series-bar-layout";
import { TimeSeriesChart } from "../time-series-chart/time-series-chart";
import { SeriesBar } from "./series-bar";

export interface ComposedChartProps extends Pick<
  TimeSeriesChartProps,
  | "animationDuration"
  | "animationEasing"
  | "aspectRatio"
  | "children"
  | "className"
  | "enterTransition"
  | "margin"
  | "onPhaseChange"
  | "revealSignature"
  | "xDataKey"
> {
  /** Gap between grouped `SeriesBar` series in px. @default 4 */
  barGap?: number;
  /** Target bar width in px (Recharts-style `barSize`). */
  barSize?: number;
  /** Data array — each row typically has a date and multiple numeric series */
  data: readonly object[];
  /** Maximum bar width in px (`maxBarSize`). */
  maxBarSize?: number;
  /** Stack `SeriesBar` segments in child order at each x (line/area are not stacked). */
  stacked?: boolean;
  /** Gap in px between stacked segments. @default 0 */
  stackGap?: number;
}

function upsertLineConfig(lines: LineConfig[], config: LineConfig) {
  const index = lines.findIndex((line) => line.dataKey === config.dataKey);

  if (index === -1) {
    lines.push(config);

    return;
  }

  lines[index] = config;
}

function tryAppendSeriesBar(
  child: ReactElement,
  lines: LineConfig[],
  barDataKeys: string[]
) {
  if (
    !isValidElement<Partial<SeriesBarProps>>(child) ||
    !(child.type === SeriesBar || getChartChildName(child) === "SeriesBar")
  ) {
    return false;
  }

  const { props } = child;

  if (props.dataKey === undefined) {
    return true;
  }

  barDataKeys.push(props.dataKey);
  upsertLineConfig(lines, {
    dataKey: props.dataKey,
    stroke: props.stroke ?? props.fill ?? "var(--color-chart-1)",
    strokeWidth: 0,
  });

  return true;
}

function tryAppendLine(child: ReactElement, lines: LineConfig[]) {
  if (
    !isValidElement<Partial<LineProps>>(child) ||
    !(child.type === Line || getChartChildName(child) === "Line")
  ) {
    return false;
  }

  const { props } = child;

  if (props.dataKey !== undefined) {
    upsertLineConfig(lines, {
      dataKey: props.dataKey,
      stroke: props.stroke ?? "var(--color-chart-1)",
      strokeWidth: props.strokeWidth ?? 2.5,
      yAxisId: props.yAxisId,
    });
  }

  return true;
}

function tryAppendArea(child: ReactElement, lines: LineConfig[]) {
  if (
    !isValidElement<Partial<AreaProps>>(child) ||
    !(child.type === Area || getChartChildName(child) === "Area")
  ) {
    return false;
  }

  const { props } = child;

  if (props.dataKey !== undefined) {
    upsertLineConfig(lines, {
      dataKey: props.dataKey,
      stroke: props.stroke ?? props.fill ?? "var(--color-chart-1)",
      strokeWidth: props.strokeWidth ?? 2,
      yAxisId: props.yAxisId,
    });
  }

  return true;
}

function extractComposedSeries(children: ReactNode) {
  const lines: LineConfig[] = [];
  const barDataKeys: string[] = [];

  for (const child of toChildList(children)) {
    if (!isValidElement(child)) {
      continue;
    }

    if (tryAppendSeriesBar(child, lines, barDataKeys)) {
      continue;
    }

    if (tryAppendLine(child, lines)) {
      continue;
    }

    tryAppendArea(child, lines);
  }

  return { barDataKeys, lines };
}

function computeComposedYScaleDomainMax(
  data: ChartDatum[],
  lines: LineConfig[],
  barDataKeys: string[]
) {
  const barSet = new Set(barDataKeys);
  let max = 0;

  for (const d of data) {
    let barSum = 0;

    for (const k of barDataKeys) {
      const v = d[k];

      if (isNumber(v)) {
        barSum += v;
      }
    }

    let rowMaxOther = 0;

    for (const line of lines) {
      if (barSet.has(line.dataKey)) {
        continue;
      }

      const v = d[line.dataKey];

      if (isNumber(v)) {
        rowMaxOther = Math.max(rowMaxOther, v);
      }
    }

    max = Math.max(max, barSum, rowMaxOther);
  }

  return max > 0 ? max : undefined;
}

export function ComposedChart({
  barGap = 4,
  barSize,
  maxBarSize,
  stacked = false,
  stackGap = 0,
  ...props
}: ComposedChartProps) {
  const { children } = props;
  const data = toChartData(props.data);

  const { lines, barDataKeys } = useMemo(
    () => extractComposedSeries(children),
    [children]
  );

  const stacksBars = stacked && barDataKeys.length > 0;

  const composedStackOffsets = useMemo(
    () => (stacksBars ? computeStackOffsets(data, barDataKeys) : undefined),
    [data, barDataKeys, stacksBars]
  );

  const yScaleDomainMax = useMemo(
    () =>
      stacksBars
        ? computeComposedYScaleDomainMax(data, lines, barDataKeys)
        : undefined,
    [data, lines, barDataKeys, stacksBars]
  );

  return (
    <TimeSeriesChart
      {...props}
      clipPathId="composed-chart-grow-clip"
      composedBarDataKeys={barDataKeys.length > 0 ? barDataKeys : undefined}
      composedBarGap={barGap}
      composedBarSize={barSize}
      composedMaxBarSize={maxBarSize}
      composedStacked={stacked}
      composedStackGap={stackGap}
      composedStackOffsets={composedStackOffsets}
      lines={lines}
      yScaleDomainMax={yScaleDomainMax}
    />
  );
}

ComposedChart.displayName = "ComposedChart";

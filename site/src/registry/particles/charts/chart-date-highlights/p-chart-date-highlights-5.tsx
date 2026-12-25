"use client";

import type { ChartBrushLayoutState } from "@/registry/charts/chart-brush/chart-brush-layout";

import { XAxis } from "@/registry/charts/chart-axis/x-axis";
import { ChartBrush } from "@/registry/charts/chart-brush/chart-brush";
import { ChartBrushLayout } from "@/registry/charts/chart-brush/chart-brush-layout";
import { Deadline } from "@/registry/charts/chart-date-highlights/deadline";
import { Weekends } from "@/registry/charts/chart-date-highlights/weekends";
import { Grid } from "@/registry/charts/chart-grid/grid";
import { ChartTooltip } from "@/registry/charts/chart-tooltip/chart-tooltip";
import { Line } from "@/registry/charts/line-chart/line";
import { LineChart } from "@/registry/charts/line-chart/line-chart";

const longRangeData = Array.from({ length: 120 }, (_, index) => ({
  date: new Date(2026, 6, 1 + index),
  value: Math.round(320 + Math.sin(index / 6) * 60 + index * 2.4),
}));

const brushStripMargin = { bottom: 4, left: 40, right: 40, top: 4 };

const LONG_RANGE_DUE_DATE = new Date(2026, 9, 1);

function renderBrushStrip({
  brushSelection,
  onBrushSelectionChange,
}: ChartBrushLayoutState) {
  return (
    <LineChart
      animationDuration={0}
      className="aspect-auto size-full h-full"
      data={longRangeData}
      margin={brushStripMargin}
      status="ready"
    >
      <Deadline date={LONG_RANGE_DUE_DATE} />
      <Line
        animate={false}
        dataKey="value"
        showHighlight={false}
        stroke="var(--color-chart-1)"
        strokeWidth={2}
      />
      <ChartBrush
        initialSelection={brushSelection ?? undefined}
        onSelectionChange={onBrushSelectionChange}
      />
    </LineChart>
  );
}

export function Particle() {
  return (
    <div className="h-90 w-full">
      <ChartBrushLayout
        brushStrip={renderBrushStrip}
        data={longRangeData}
        enabled
        height={72}
      >
        {({ xDomain, xDomainSlotCount }) => (
          <LineChart
            className="aspect-auto size-full h-full"
            data={longRangeData}
            tweenYDomainOnXDomainChange
            xDomain={xDomain}
            xDomainSlotCount={xDomainSlotCount}
            yDomainTween
          >
            <Grid horizontal />
            <Weekends />
            <Deadline date={LONG_RANGE_DUE_DATE} label="Launch" />
            <Line
              dataKey="value"
              stroke="var(--color-chart-1)"
              strokeWidth={2}
            />
            <XAxis />
            <ChartTooltip />
          </LineChart>
        )}
      </ChartBrushLayout>
    </div>
  );
}

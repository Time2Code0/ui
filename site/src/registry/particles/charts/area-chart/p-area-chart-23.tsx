"use client";

import type { ChartBrushLayoutState } from "@/registry/charts/chart-brush/chart-brush-layout";

import { Area } from "@/registry/charts/area-chart/area";
import { AreaChart } from "@/registry/charts/area-chart/area-chart";
import { XAxis } from "@/registry/charts/chart-axis/x-axis";
import { ChartBrush } from "@/registry/charts/chart-brush/chart-brush";
import { ChartBrushLayout } from "@/registry/charts/chart-brush/chart-brush-layout";
import { Grid } from "@/registry/charts/chart-grid/grid";
import { ChartTooltip } from "@/registry/charts/chart-tooltip/chart-tooltip";

const DATA_KEY = "value";

const brushData = Array.from({ length: 30 }, (_, index) => {
  const date = new Date("2025-01-01");
  date.setDate(date.getDate() + index);

  return {
    date,
    [DATA_KEY]: Math.round(420 + Math.sin(index * 0.7) * 90 + index * 14),
  };
});

const brushStripMargin = { bottom: 4, left: 40, right: 40, top: 4 };

function renderBrushStrip({
  brushSelection,
  onBrushSelectionChange,
}: ChartBrushLayoutState) {
  return (
    <AreaChart
      animationDuration={0}
      className="aspect-auto size-full h-full"
      data={brushData}
      margin={brushStripMargin}
      status="ready"
    >
      <Area
        animate={false}
        dataKey={DATA_KEY}
        fadeEdges
        fill="var(--color-chart-1)"
        fillOpacity={0.15}
        showHighlight={false}
        strokeWidth={2}
      />
      <ChartBrush
        fadeOuterEdges
        initialSelection={brushSelection ?? undefined}
        onSelectionChange={onBrushSelectionChange}
        selectionPattern={{
          color: "color-mix(in oklch, var(--color-chart-1) 20%, transparent)",
          preset: "diagonal",
        }}
      />
    </AreaChart>
  );
}

export function Particle() {
  return (
    <div className="h-90 w-full">
      <ChartBrushLayout
        brushStrip={renderBrushStrip}
        data={brushData}
        enabled
        height={72}
      >
        {({ xDomain, xDomainSlotCount }) => (
          <AreaChart
            className="aspect-auto size-full h-full"
            data={brushData}
            tweenYDomainOnXDomainChange
            xDomain={xDomain}
            xDomainSlotCount={xDomainSlotCount}
            yDomainTween
          >
            <Grid
              horizontal
              stroke="color-mix(in oklab, var(--color-foreground) 10%, transparent)"
            />
            <Area
              dataKey={DATA_KEY}
              fadeEdges
              fill="var(--color-chart-1)"
              fillOpacity={0.35}
              strokeWidth={2}
            />
            <XAxis />
            <ChartTooltip />
          </AreaChart>
        )}
      </ChartBrushLayout>
    </div>
  );
}

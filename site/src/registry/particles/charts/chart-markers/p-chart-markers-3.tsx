"use client";

import type { ChartValue } from "@/registry/charts/chart-utils/chart-data";

import { Area } from "@/registry/charts/area-chart/area";
import { AreaChart } from "@/registry/charts/area-chart/area-chart";
import { XAxis } from "@/registry/charts/chart-axis/x-axis";
import {
  chartCssVars,
  useChart,
} from "@/registry/charts/chart-core/chart-context";
import { Grid } from "@/registry/charts/chart-grid/grid";
import { ChartTooltip } from "@/registry/charts/chart-tooltip/chart-tooltip";
import { toDate } from "@/registry/charts/chart-utils/chart-data";

const START = new Date(2024, 0, 1).getTime();

const DAY_MS = 24 * 60 * 60 * 1000;

function dayAt(index: number) {
  return new Date(START + index * DAY_MS);
}

const chartData = Array.from({ length: 14 }, (_, i) => ({
  date: dayAt(i),
  value: Math.floor(
    1200 + i * 55 + Math.sin(i / 1.6) * 260 + Math.cos(i / 0.9) * 90
  ),
}));

interface DiamondMarker {
  date: Date;
  title: string;
}

function isSameDay(a: ChartValue, b: Date) {
  return toDate(a).toDateString() === b.toDateString();
}

function DiamondMarkers({
  items,
  size = 8,
  y = -12,
}: {
  items: DiamondMarker[];
  size?: number;
  y?: number;
}) {
  const { xScale, innerHeight, tooltipData, isLoaded } = useChart();
  const half = size / 2;

  return (
    <g
      className="pointer-events-none transition-opacity duration-300 ease-[ease-out]"
      opacity={isLoaded ? 1 : 0}
    >
      {items.map((marker) => {
        const x = xScale(marker.date) ?? 0;

        const active = tooltipData
          ? isSameDay(tooltipData.point.date, marker.date)
          : false;

        return (
          <g key={marker.date.toISOString()} transform={`translate(${x}, 0)`}>
            <line
              stroke={chartCssVars.markerBorder}
              strokeDasharray="4,4"
              strokeOpacity={active ? 1 : 0.7}
              x1={0}
              x2={0}
              y1={y + half + 4}
              y2={innerHeight}
            />
            <rect
              fill={chartCssVars.foregroundMuted}
              height={size}
              transform={`translate(0, ${y}) rotate(45)`}
              width={size}
              x={-half}
              y={-half}
            />
          </g>
        );
      })}
    </g>
  );
}

const diamondMarkers: DiamondMarker[] = [
  { date: dayAt(4), title: "Deploy" },
  { date: dayAt(9), title: "Pricing change" },
];

function DiamondTooltipContent({ items }: { items: DiamondMarker[] }) {
  const { tooltipData } = useChart();

  const active = tooltipData
    ? items.filter((m) => isSameDay(tooltipData.point.date, m.date))
    : [];

  if (active.length === 0) {
    return null;
  }

  return (
    <div className="mt-2 space-y-1 border-t border-foreground-muted pt-2">
      {active.map((m) => (
        <div
          className="flex items-center gap-2 text-sm text-foreground"
          key={m.title}
        >
          <span aria-hidden className="size-2 rotate-45 bg-foreground-muted" />
          {m.title}
        </div>
      ))}
    </div>
  );
}

export function Particle() {
  return (
    <div className="w-full">
      <AreaChart data={chartData}>
        <Grid horizontal />
        <Area
          dataKey="value"
          fill="var(--color-chart-1)"
          fillOpacity={0.15}
          strokeWidth={2}
        />
        <DiamondMarkers items={diamondMarkers} />
        <XAxis />
        <ChartTooltip>
          <DiamondTooltipContent items={diamondMarkers} />
        </ChartTooltip>
      </AreaChart>
    </div>
  );
}

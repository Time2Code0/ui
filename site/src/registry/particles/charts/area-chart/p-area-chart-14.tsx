"use client";

import { Area } from "@/registry/charts/area-chart/area";
import { AreaChart } from "@/registry/charts/area-chart/area-chart";
import { XAxis } from "@/registry/charts/chart-axis/x-axis";
import { Grid } from "@/registry/charts/chart-grid/grid";
import { ChartTooltip } from "@/registry/charts/chart-tooltip/chart-tooltip";

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);

  return next;
}

const WEEKLY_VISITOR_COUNTS = [820, 940, 880, 1020, 960, 1100, 420] as const;

function buildWeeklyVisitorsData(now: Date = new Date()) {
  const today = startOfDay(now);

  return WEEKLY_VISITOR_COUNTS.map((visitors, index) => {
    const offset = index - (WEEKLY_VISITOR_COUNTS.length - 1);
    const date = new Date(today);
    date.setDate(today.getDate() + offset);

    return {
      date,
      projected: offset === 0,
      visitors,
    };
  });
}

const weeklyVisitorsData = buildWeeklyVisitorsData();

const weeklyVisitorsDashFromIndex = weeklyVisitorsData.length - 2;

export function Particle() {
  return (
    <AreaChart
      data={weeklyVisitorsData}
      margin={{ bottom: 40, left: 8, right: 8, top: 20 }}
      xDataKey="date"
    >
      <Grid horizontal />
      <Area
        dashArray="6,4"
        dashFromIndex={weeklyVisitorsDashFromIndex}
        dataKey="visitors"
        fill="var(--color-chart-1)"
        fillOpacity={0.35}
        stroke="var(--color-chart-1)"
      />
      <XAxis tickMode="data" />
      <ChartTooltip />
    </AreaChart>
  );
}

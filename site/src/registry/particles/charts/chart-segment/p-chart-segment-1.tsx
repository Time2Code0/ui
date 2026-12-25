"use client";

import { useEffect, useState } from "react";

import { XAxis } from "@/registry/charts/chart-axis/x-axis";
import { useChart } from "@/registry/charts/chart-core/chart-context";
import { Grid } from "@/registry/charts/chart-grid/grid";
import {
  SegmentBackground,
  SegmentLineFrom,
  SegmentLineTo,
} from "@/registry/charts/chart-segment/segment";
import { ChartTooltip } from "@/registry/charts/chart-tooltip/chart-tooltip";
import { isNumber } from "@/registry/charts/chart-utils/type-guards";
import { Line } from "@/registry/charts/line-chart/line";
import { LineChart } from "@/registry/charts/line-chart/line-chart";

interface SegmentStats {
  change: number;
  changePct: number;
  endDate: Date;
  startDate: Date;
  value: number;
}

const chartData = [
  { date: new Date(Date.now() - 29 * 24 * 60 * 60 * 1000), users: 1200 },
  { date: new Date(Date.now() - 27 * 24 * 60 * 60 * 1000), users: 1100 },
  { date: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000), users: 1380 },
  { date: new Date(Date.now() - 23 * 24 * 60 * 60 * 1000), users: 1600 },
  { date: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000), users: 1550 },
  { date: new Date(Date.now() - 19 * 24 * 60 * 60 * 1000), users: 1680 },
  { date: new Date(Date.now() - 17 * 24 * 60 * 60 * 1000), users: 1620 },
  { date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), users: 1720 },
  { date: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000), users: 1780 },
  { date: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000), users: 1920 },
  { date: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000), users: 1750 },
  { date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), users: 2050 },
  { date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), users: 2100 },
  { date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), users: 2050 },
  { date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), users: 2320 },
  { date: new Date(), users: 2400 },
];

function SegmentBridge({
  onSegmentChange,
}: {
  onSegmentChange: (stats: SegmentStats | null) => void;
}) {
  const { selection, data, xAccessor } = useChart();

  useEffect(() => {
    if (selection?.active !== true) {
      onSegmentChange(null);

      return;
    }

    const startIdx = Math.max(0, selection.startIndex);
    const endIdx = Math.min(data.length - 1, selection.endIndex);

    if (startIdx >= endIdx) {
      onSegmentChange(null);

      return;
    }

    const startPoint = data[startIdx];
    const endPoint = data[endIdx];

    if (!(startPoint && endPoint)) {
      onSegmentChange(null);

      return;
    }

    const startVal = startPoint.users;
    const endVal = endPoint.users;

    if (!(isNumber(startVal) && isNumber(endVal))) {
      onSegmentChange(null);

      return;
    }

    onSegmentChange({
      change: endVal - startVal,
      changePct: startVal === 0 ? 0 : ((endVal - startVal) / startVal) * 100,
      endDate: xAccessor(endPoint),
      startDate: xAccessor(startPoint),
      value: endVal,
    });
  }, [selection, data, xAccessor, onSegmentChange]);

  return null;
}

const formatDay = (date: Date) =>
  date.toLocaleDateString("en-US", { day: "numeric", month: "short" });

function getOverallStats() {
  const now = new Date();

  const { date: startDate, users: first } = chartData[0] ?? {
    date: now,
    users: 0,
  };

  const { date: endDate, users: last } = chartData.at(-1) ?? {
    date: now,
    users: 0,
  };

  return {
    change: last - first,
    changePct: first > 0 ? ((last - first) / first) * 100 : 0,
    endDate,
    startDate,
    value: last,
  } satisfies SegmentStats;
}

export function Particle() {
  const [stats, setStats] = useState<SegmentStats | null>(null);

  const { change, changePct, endDate, startDate, value } =
    stats ?? getOverallStats();

  const isPositive = change >= 0;
  const sign = isPositive ? "+" : "";

  return (
    <div className="w-full">
      <div className="mb-4 space-y-1">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold tabular-nums">
            {value.toLocaleString()}
          </span>
          <span className="text-sm text-foreground-muted">users</span>
        </div>
        <div className="flex items-baseline gap-2 text-sm">
          <span
            className={
              isPositive
                ? "text-success-foreground"
                : "text-destructive-foreground"
            }
          >
            {sign}
            {change.toLocaleString()} ({sign}
            {changePct.toFixed(1)}%)
          </span>
          <span className="text-foreground-muted">
            {formatDay(startDate)} &ndash; {formatDay(endDate)}
          </span>
        </div>
      </div>

      <LineChart data={chartData}>
        <Grid horizontal />
        <Line dataKey="users" stroke="var(--color-chart-1)" />
        <SegmentBackground />
        <SegmentLineFrom />
        <SegmentLineTo />
        <XAxis />
        <ChartTooltip />
        <SegmentBridge onSegmentChange={setStats} />
      </LineChart>
    </div>
  );
}

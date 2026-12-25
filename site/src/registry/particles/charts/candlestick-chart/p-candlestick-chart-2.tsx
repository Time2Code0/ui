"use client";

import type { OHLCDataPoint } from "@/registry/charts/candlestick-chart/candlestick-chart";
import type { ChartDatum } from "@/registry/charts/chart-utils/chart-data";

import { Candlestick } from "@/registry/charts/candlestick-chart/candlestick";
import { CandlestickChart } from "@/registry/charts/candlestick-chart/candlestick-chart";
import { XAxis } from "@/registry/charts/chart-axis/x-axis";
import { LinearGradient } from "@/registry/charts/chart-gradients/gradients";
import { ChartTooltip } from "@/registry/charts/chart-tooltip/chart-tooltip";
import { readNumber, toDate } from "@/registry/charts/chart-utils/chart-data";

const candlestickOhlcData: OHLCDataPoint[] = (() => {
  const points: OHLCDataPoint[] = [];
  const days = 30;
  let open = 100;
  const base = new Date(2024, 0, 1).getTime();

  for (let i = 0; i < days; i += 1) {
    const date = new Date(base + i * 24 * 60 * 60 * 1000);
    const volatility = 1.5 + Math.random() * 1.5;
    const drift = (Math.random() - 0.48) * volatility;
    const high = open + Math.abs(drift) * (1.5 + Math.random());
    const low = open - Math.abs(drift) * (1.5 + Math.random());
    const close = low + Math.random() * (high - low);
    points.push({ close, date, high, low, open });
    open = close;
  }

  return points;
})();

const formatPrice = (value: number) => `$${value.toFixed(2)}`;

function CandlestickTooltipContent({
  point,
}: {
  point: ChartDatum;
  index: number;
}) {
  const date = toDate(point.date);
  const open = readNumber(point, "open") ?? 0;
  const high = readNumber(point, "high") ?? 0;
  const low = readNumber(point, "low") ?? 0;
  const close = readNumber(point, "close") ?? 0;

  return (
    <div className="px-3 py-2.5">
      <div className="mb-1.5 text-xs font-medium text-foreground opacity-60">
        {date.toLocaleDateString("en-US", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}
      </div>
      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
        <span className="text-foreground-muted">Open</span>
        <span className="text-foreground tabular-nums">
          {formatPrice(open)}
        </span>
        <span className="text-foreground-muted">High</span>
        <span className="text-success-foreground tabular-nums">
          {formatPrice(high)}
        </span>
        <span className="text-foreground-muted">Low</span>
        <span className="text-destructive-foreground tabular-nums">
          {formatPrice(low)}
        </span>
        <span className="text-foreground-muted">Close</span>
        <span className="text-foreground tabular-nums">
          {formatPrice(close)}
        </span>
      </div>
    </div>
  );
}

function candlestickIndicatorColor(point: ChartDatum) {
  const close = readNumber(point, "close") ?? 0;
  const open = readNumber(point, "open") ?? 0;

  return close >= open
    ? "var(--color-success-foreground)"
    : "var(--color-destructive-foreground)";
}

export function Particle() {
  return (
    <CandlestickChart
      data={candlestickOhlcData}
      margin={{ bottom: 40, left: 8, right: 8, top: 20 }}
      className="h-80"
    >
      <LinearGradient
        from="var(--color-lime-400)"
        id="candlestick-hero-up"
        to="var(--color-emerald-500)"
      />
      <LinearGradient
        from="var(--color-yellow-400)"
        id="candlestick-hero-down"
        to="var(--color-red-500)"
      />
      <Candlestick
        fadedOpacity={0.25}
        negativeFill="url(#candlestick-hero-down)"
        positiveFill="url(#candlestick-hero-up)"
      />
      <ChartTooltip
        content={CandlestickTooltipContent}
        indicatorColor={candlestickIndicatorColor}
        showDots={false}
      />
      <XAxis />
    </CandlestickChart>
  );
}

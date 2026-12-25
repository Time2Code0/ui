"use client";

import type { ChartDatum } from "@/registry/charts/chart-utils/chart-data";
import type { LiveLinePoint } from "@/registry/charts/live-line-chart/live-line-chart";

import { useEffect, useRef, useState } from "react";

import { ChartTooltip } from "@/registry/charts/chart-tooltip/chart-tooltip";
import { readNumber, toDate } from "@/registry/charts/chart-utils/chart-data";
import { LiveLine } from "@/registry/charts/live-line-chart/live-line";
import { LiveLineChart } from "@/registry/charts/live-line-chart/live-line-chart";
import { LiveXAxis } from "@/registry/charts/live-line-chart/live-x-axis";
import { LiveYAxis } from "@/registry/charts/live-line-chart/live-y-axis";

function createSeed(initialPrice: number, intervalMs: number) {
  const now = Date.now() / 1000;
  const points: LiveLinePoint[] = [];
  let price = initialPrice;
  let momentum = 0;

  for (let step = 30; step > 0; step -= 1) {
    momentum = momentum * 0.92 + (Math.random() - 0.48) * 0.012;
    price = Math.max(price * (1 + momentum), 1);
    points.push({
      time: now - step * (intervalMs / 1000),
      value: Math.round(price * 100) / 100,
    });
  }

  return { momentum, points, price };
}

function useLiveData(initialPrice: number, intervalMs: number) {
  const [data, setData] = useState<LiveLinePoint[]>([]);
  const [value, setValue] = useState(initialPrice);
  const priceRef = useRef(initialPrice);
  const momentumRef = useRef(0);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const seed = createSeed(initialPrice, intervalMs);

      priceRef.current = seed.price;
      momentumRef.current = seed.momentum;
      setData(seed.points);
      setValue(seed.price);
    });

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [initialPrice, intervalMs]);

  useEffect(() => {
    const id = setInterval(() => {
      momentumRef.current =
        momentumRef.current * 0.88 + (Math.random() - 0.48) * 0.008;
      momentumRef.current *= 0.995;
      priceRef.current *= 1 + momentumRef.current;
      priceRef.current = Math.max(priceRef.current, 1);
      const rounded = Math.round(priceRef.current * 100) / 100;
      setData((prev) => {
        const cutoff = Date.now() / 1000 - 60;

        return [
          ...prev.filter((p) => p.time >= cutoff),
          { time: Date.now() / 1000, value: rounded },
        ];
      });
      setValue(rounded);
    }, intervalMs);

    return () => {
      clearInterval(id);
    };
  }, [intervalMs]);

  return { data, value };
}

const formatUsd = (value: number) => `$${value.toFixed(2)}`;

function renderTooltip({ point }: { point: ChartDatum }) {
  const date = toDate(point.date);

  const time = date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    hour12: false,
    minute: "2-digit",
    second: "2-digit",
  });

  const val = readNumber(point, "value") ?? 0;

  return (
    <div className="px-3 py-2.5">
      <div className="mb-1.5 text-xs font-medium text-foreground opacity-60">
        {time}
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-foreground-muted">Price</span>
        <span className="ms-auto font-medium text-foreground tabular-nums">
          {formatUsd(val)}
        </span>
      </div>
    </div>
  );
}

export function Particle() {
  const { data, value } = useLiveData(142.5, 600);

  return (
    <div className="w-full">
      <LiveLineChart
        data={data}
        margin={{ bottom: 40, left: 56, right: 16, top: 16 }}
        className="h-65"
        value={value}
        window={30}
      >
        <LiveLine
          dataKey="value"
          formatValue={formatUsd}
          stroke="var(--color-chart-1)"
        />
        <ChartTooltip content={renderTooltip} showDatePill={false} />
        <LiveXAxis />
        <LiveYAxis formatValue={formatUsd} position="left" />
      </LiveLineChart>
    </div>
  );
}

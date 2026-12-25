"use client";

import type { ChartDatum } from "@/registry/charts/chart-utils/chart-data";
import type { LiveLinePoint } from "@/registry/charts/live-line-chart/live-line-chart";

import { useEffect, useRef, useState } from "react";

import { ChartTooltip } from "@/registry/charts/chart-tooltip/chart-tooltip";
import { readNumber } from "@/registry/charts/chart-utils/chart-data";
import { LiveLine } from "@/registry/charts/live-line-chart/live-line";
import { LiveLineChart } from "@/registry/charts/live-line-chart/live-line-chart";
import { LiveXAxis } from "@/registry/charts/live-line-chart/live-x-axis";
import { LiveYAxis } from "@/registry/charts/live-line-chart/live-y-axis";

function createSeed(initialPrice: number, intervalMs: number) {
  const now = Date.now() / 1000;
  const points: LiveLinePoint[] = [];
  let price = initialPrice;
  let momentum = 0;

  for (let step = 40; step > 0; step -= 1) {
    momentum = momentum * 0.92 + (Math.random() - 0.48) * 0.012;
    price = Math.max(price * (1 + momentum), 1);
    points.push({
      time: now - step * (intervalMs / 1000),
      value: Math.round(price * 100) / 100,
    });
  }

  return { momentum, points, price };
}

function useLiveData(initialPrice: number, intervalMs: number, paused = false) {
  const [data, setData] = useState<LiveLinePoint[]>([]);
  const [value, setValue] = useState(initialPrice);
  const priceRef = useRef(initialPrice);
  const momentumRef = useRef(0);
  const isPaused = paused;
  const pausedRef = useRef(isPaused);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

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
      if (pausedRef.current) {
        return;
      }

      momentumRef.current =
        momentumRef.current * 0.88 + (Math.random() - 0.48) * 0.008;
      momentumRef.current *= 0.995;
      priceRef.current *= 1 + momentumRef.current;
      priceRef.current = Math.max(priceRef.current, 1);
      const rounded = Math.round(priceRef.current * 100) / 100;
      setData((prev) => {
        const cutoff = Date.now() / 1000 - 120;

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

const formatSats = (value: number) => `${value.toFixed(5)} BTC`;

function renderTooltip({ point }: { point: ChartDatum }) {
  return (
    <div className="px-3 py-2.5 text-sm tabular-nums">
      {formatSats(readNumber(point, "value") ?? 0)}
    </div>
  );
}

export function Particle() {
  const { data, value } = useLiveData(0.00234, 500);

  return (
    <LiveLineChart
      data={data}
      exaggerate
      margin={{ bottom: 40, left: 36, right: 8, top: 20 }}
      nowOffsetUnits={1}
      className="h-55"
      value={value}
      window={20}
    >
      <LiveLine
        dataKey="value"
        dotSize={4}
        formatValue={formatSats}
        stroke="var(--color-chart-3)"
      />
      <ChartTooltip content={renderTooltip} showDatePill={false} />
      <LiveXAxis />
      <LiveYAxis formatValue={formatSats} position="left" />
    </LiveLineChart>
  );
}

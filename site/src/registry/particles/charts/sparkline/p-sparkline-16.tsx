"use client";

import type { SparklineCrosshair } from "@/registry/charts/sparkline/sparkline";

import { LineSparkline } from "@/registry/charts/sparkline/sparkline";

const crosshairs: Exclude<SparklineCrosshair, false>[] = [
  "dashed",
  "solid",
  "gradient",
];

function makeSparkData(seed: number, length = 24, base = 100, trend = 1.5) {
  return Array.from({ length }, (_, i) => ({
    day: `Day ${i + 1}`,
    value: Math.round(
      base +
        trend * i +
        Math.sin(i * 0.7 + seed) * base * 0.12 +
        Math.cos(i * 1.9 + seed * 2) * base * 0.06
    ),
  }));
}

const revenue = makeSparkData(1, 24, 4200, 40);

export function Particle() {
  return (
    <div className="grid w-full max-w-2xl gap-6 py-4 sm:grid-cols-3">
      {crosshairs.map((crosshair) => (
        <div className="flex flex-col gap-2" key={crosshair}>
          <span className="text-xs text-foreground-muted">{crosshair}</span>
          <LineSparkline
            crosshair={crosshair}
            data={revenue}
            dataKey="value"
            height={48}
          />
        </div>
      ))}
    </div>
  );
}

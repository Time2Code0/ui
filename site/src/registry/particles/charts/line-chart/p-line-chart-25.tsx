"use client";

import { useState } from "react";

import { Grid } from "@/registry/charts/chart-grid/grid";
import { Line } from "@/registry/charts/line-chart/line";
import { LineChart } from "@/registry/charts/line-chart/line-chart";
import { Button } from "@/registry/ui/button";

const DATA_KEY = "value";

const readyData = Array.from({ length: 12 }, (_, index) => {
  const date = new Date("2025-01-01");
  date.setDate(date.getDate() + index);

  return {
    date,
    [DATA_KEY]: Math.round(420 + Math.sin(index * 0.9) * 80 + index * 18),
  };
});

/** Local preview for loading ↔ ready orchestration (stack 4). */
export function Particle() {
  const [status, setStatus] = useState<"loading" | "ready">("loading");
  const [loadingStyle, setLoadingStyle] = useState<"pulse" | "sweep">("pulse");

  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => {
            setStatus("loading");
          }}
          size="sm"
          variant={status === "loading" ? "default" : "outline"}
        >
          Loading
        </Button>
        <Button
          onClick={() => {
            setStatus("ready");
          }}
          size="sm"
          variant={status === "ready" ? "default" : "outline"}
        >
          Ready
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => {
            setLoadingStyle("pulse");
          }}
          size="sm"
          variant={loadingStyle === "pulse" ? "default" : "outline"}
        >
          Pulse
        </Button>
        <Button
          onClick={() => {
            setLoadingStyle("sweep");
          }}
          size="sm"
          variant={loadingStyle === "sweep" ? "default" : "outline"}
        >
          Sweep
        </Button>
      </div>
      <div className="w-full">
        <LineChart
          animationDuration={1100}
          data={readyData}
          loadingLabel="Loading revenue…"
          status={status}
          yDomainTween
        >
          <Grid
            horizontal
            loadingStroke="color-mix(in oklab, var(--color-foreground) 5%, transparent)"
            shimmer={loadingStyle === "pulse"}
            shimmerSync
            stroke="color-mix(in oklab, var(--color-foreground) 10%, transparent)"
          />
          <Line
            dataKey={DATA_KEY}
            fadeEdges
            loadingStroke="var(--color-foreground)"
            loadingStrokeOpacity={0.5}
            loadingStyle={loadingStyle}
            showHighlight
            stroke="var(--color-chart-1)"
          />
        </LineChart>
      </div>
    </div>
  );
}

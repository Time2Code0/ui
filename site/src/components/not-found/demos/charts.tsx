"use client";

import type { OHLCDataPoint } from "@/registry/charts/candlestick-chart/candlestick-chart";
import type { HeatmapColumn } from "@/registry/charts/heatmap-chart/heatmap-context";
import type { SunburstNode } from "@/registry/charts/sunburst-chart/sunburst";

import { createElement } from "react";

import { useReducedMotion } from "motion/react";

import { Area } from "@/registry/charts/area-chart/area";
import { AreaChart } from "@/registry/charts/area-chart/area-chart";
import { Bar } from "@/registry/charts/bar-chart/bar";
import { BarChart } from "@/registry/charts/bar-chart/bar-chart";
import { BarXAxis } from "@/registry/charts/bar-chart/bar-x-axis";
import { Candlestick } from "@/registry/charts/candlestick-chart/candlestick";
import { CandlestickChart } from "@/registry/charts/candlestick-chart/candlestick-chart";
import { XAxis } from "@/registry/charts/chart-axis/x-axis";
import { Grid } from "@/registry/charts/chart-grid/grid";
import { ComposedChart } from "@/registry/charts/composed-chart/composed-chart";
import { SeriesBar } from "@/registry/charts/composed-chart/series-bar";
import { FunnelChart } from "@/registry/charts/funnel-chart/funnel-chart";
import { Gauge } from "@/registry/charts/gauge-chart/gauge";
import { HeatmapCells } from "@/registry/charts/heatmap-chart/heatmap-cells";
import { HeatmapChart } from "@/registry/charts/heatmap-chart/heatmap-chart";
import { HeatmapInteractionProvider } from "@/registry/charts/heatmap-chart/heatmap-context";
import { HeatmapXAxis } from "@/registry/charts/heatmap-chart/heatmap-x-axis";
import { Line } from "@/registry/charts/line-chart/line";
import { LineChart } from "@/registry/charts/line-chart/line-chart";
import { PieChart } from "@/registry/charts/pie-chart/pie-chart";
import { PieSlice } from "@/registry/charts/pie-chart/pie-slice";
import { RadarArea } from "@/registry/charts/radar-chart/radar-area";
import { RadarAxis } from "@/registry/charts/radar-chart/radar-axis";
import { RadarChart } from "@/registry/charts/radar-chart/radar-chart";
import { RadarGrid } from "@/registry/charts/radar-chart/radar-grid";
import { RadarLabels } from "@/registry/charts/radar-chart/radar-labels";
import { Ring } from "@/registry/charts/ring-chart/ring";
import { RingCenter } from "@/registry/charts/ring-chart/ring-center";
import { RingChart } from "@/registry/charts/ring-chart/ring-chart";
import { Scatter } from "@/registry/charts/scatter-chart/scatter";
import { ScatterChart } from "@/registry/charts/scatter-chart/scatter-chart";
import { AreaSparkline } from "@/registry/charts/sparkline/sparkline";
import { buildArcs } from "@/registry/charts/sunburst-chart/sunburst";
import { SunburstCenter } from "@/registry/charts/sunburst-chart/sunburst-center";
import { SunburstChart } from "@/registry/charts/sunburst-chart/sunburst-chart";
import { SunburstSegment } from "@/registry/charts/sunburst-chart/sunburst-segment";

const instantEnter = { enterStaggerScale: 0, enterTransition: { duration: 0 } };

const color = (index: number) => `var(--color-chart-${index})`;

const margin = { bottom: 28, left: 16, right: 16, top: 8 };

const daily = Array.from({ length: 30 }, (_, index) => ({
  costs: 9000 + index * 260 + Math.sin(index * 1.3) * 900,
  date: new Date(2026, 0, 1 + index),
  orders: 34 + index * 0.7 + Math.sin(index / 3) * 14,
  revenue: 12_000 + index * 380 + Math.sin(index * 0.9) * 1500,
}));

const monthly = [
  { desktop: 4000, mobile: 2400, month: "Jan" },
  { desktop: 5000, mobile: 3000, month: "Feb" },
  { desktop: 3500, mobile: 2800, month: "Mar" },
  { desktop: 4200, mobile: 3200, month: "Apr" },
  { desktop: 5500, mobile: 3800, month: "May" },
];

const visits = [186, 305, 237, 130, 209, 264].map((desktop, month) => ({
  date: new Date(2026, month, 1),
  desktop,
}));

const candles: OHLCDataPoint[] = (
  [
    [100, 108, 96, 104],
    [104, 112, 101, 109],
    [109, 115, 105, 108],
    [108, 114, 102, 110],
    [110, 118, 108, 115],
    [115, 120, 111, 113],
    [113, 119, 110, 117],
    [117, 124, 115, 121],
    [121, 126, 118, 120],
    [120, 128, 117, 125],
  ] satisfies [number, number, number, number][]
).map(([open, high, low, close], index) => ({
  close,
  date: new Date(2026, 0, 1 + index),
  high,
  low,
  open,
}));

const funnel = [
  { displayValue: "12.4k", label: "Visitors", value: 12_400 },
  { displayValue: "6.8k", label: "Leads", value: 6800 },
  { displayValue: "3.2k", label: "Qualified", value: 3200 },
  { displayValue: "1.5k", label: "Won", value: 1500 },
];

const channels = [
  { color: color(1), label: "Search", maxValue: 5000, value: 4250 },
  { color: color(2), label: "Social", maxValue: 5000, value: 3120 },
  { color: color(3), label: "Email", maxValue: 5000, value: 2100 },
  { color: color(4), label: "Direct", maxValue: 5000, value: 1580 },
];

const metrics = [
  { key: "speed", label: "Speed" },
  { key: "reach", label: "Reach" },
  { key: "cost", label: "Cost" },
  { key: "quality", label: "Quality" },
  { key: "trust", label: "Trust" },
];

const campaigns = [
  {
    color: color(1),
    label: "Search",
    values: { cost: 70, quality: 75, reach: 68, speed: 72, trust: 65 },
  },
  {
    color: color(3),
    label: "Newsletter",
    values: { cost: 92, quality: 88, reach: 40, speed: 45, trust: 90 },
  },
];

const scatter = Array.from({ length: 24 }, (_, index) => ({
  conversions: 70 + Math.cos(index / 2.5) * 55 + ((index * 7) % 35),
  date: new Date(2025, index, 1),
  sessions: 140 + Math.sin(index / 3) * 90 + ((index * 11) % 40),
}));

const trend = Array.from({ length: 24 }, (_, index) => ({
  value: 42 + index * 1.4 + Math.sin(index * 0.7) * 6,
}));

const WEEKS = 26;

const activity: HeatmapColumn[] = Array.from({ length: WEEKS }, (_, week) => ({
  bin: week,
  bins: Array.from({ length: 7 }, (_day, day) => ({
    bin: day,
    count: Math.max(0, ((week * 13 + day * 29 + week * day * 7) % 9) - 4),
    date: new Date(2026, 0, 4 + week * 7 + day),
  })),
}));

const revenueTree: SunburstNode = {
  children: [
    {
      children: [
        { name: "Enterprise", value: 160 },
        { name: "Pro", value: 145 },
        { name: "Starter", value: 95 },
      ],
      name: "Product",
    },
    {
      children: [
        { name: "Consulting", value: 160 },
        { name: "Support", value: 90 },
      ],
      name: "Services",
    },
    {
      children: [
        { name: "Referrals", value: 120 },
        { name: "Resellers", value: 110 },
      ],
      name: "Partners",
    },
  ],
  name: "Revenue",
};

const { arcs } = buildArcs(revenueTree);

function AreaChartDemo() {
  return (
    <AreaChart aspectRatio="564 / 192" data={daily} margin={margin}>
      <Grid horizontal />
      <Area dataKey="revenue" fadeEdges fill={color(1)} fillOpacity={0.3} />
      <Area dataKey="costs" fadeEdges fill={color(2)} fillOpacity={0.3} />
      <XAxis />
    </AreaChart>
  );
}

function BarChartDemo() {
  return (
    <BarChart
      aspectRatio="364 / 192"
      data={monthly}
      margin={margin}
      xDataKey="month"
    >
      <Grid horizontal />
      <Bar dataKey="desktop" fill={color(1)} lineCap="round" />
      <Bar dataKey="mobile" fill={color(3)} lineCap="round" />
      <BarXAxis />
    </BarChart>
  );
}

function CandlestickChartDemo() {
  return (
    <CandlestickChart data={candles} margin={margin} className="h-48">
      <Candlestick />
      <XAxis />
    </CandlestickChart>
  );
}

function ComposedChartDemo() {
  return (
    <ComposedChart
      aspectRatio="564 / 192"
      data={daily}
      margin={margin}
      maxBarSize={12}
      xDataKey="date"
    >
      <Grid horizontal />
      <SeriesBar dataKey="costs" fill={color(3)} radius={3} />
      <Line dataKey="revenue" stroke={color(1)} strokeWidth={2.5} />
      <XAxis />
    </ComposedChart>
  );
}

function FunnelChartDemo() {
  const reducedMotion = useReducedMotion();

  return (
    <FunnelChart
      color={color(1)}
      data={funnel}
      layers={3}
      orientation="horizontal"
      className="aspect-564/192"
      {...(reducedMotion === true && {
        enterTransition: instantEnter.enterTransition,
        staggerDelay: 0,
      })}
    />
  );
}

function GaugeDemo() {
  return (
    <Gauge
      centerValue={428_000}
      defaultLabel="Run rate"
      formatOptions={{
        currency: "USD",
        maximumFractionDigits: 0,
        notation: "compact",
        style: "currency",
      }}
      height={196}
      inactiveFillOpacity={0.4}
      spacing={25}
      value={66}
      width={240}
    />
  );
}

function HeatmapChartDemo() {
  return (
    <HeatmapInteractionProvider>
      <HeatmapChart
        className="w-full min-w-0"
        data={activity}
        gap={3}
        layout="fluid"
        margin={{ bottom: 0, left: 4, right: 4, top: 24 }}
      >
        <HeatmapCells cornerRadius={3} />
        <HeatmapXAxis />
      </HeatmapChart>
    </HeatmapInteractionProvider>
  );
}

function LineChartDemo() {
  return (
    <LineChart aspectRatio="364 / 192" data={visits} margin={margin}>
      <Grid horizontal />
      <Line dataKey="desktop" strokeWidth={2} />
      <XAxis />
    </LineChart>
  );
}

function PieChartDemo() {
  const reducedMotion = useReducedMotion();

  return (
    <PieChart
      data={channels}
      innerRadius={52}
      padAngle={0.03}
      size={184}
      {...(reducedMotion === true && instantEnter)}
    >
      {channels.map(({ label }, index) => (
        <PieSlice index={index} key={label} />
      ))}
    </PieChart>
  );
}

function RadarChartDemo() {
  const reducedMotion = useReducedMotion();

  return (
    <RadarChart
      data={campaigns}
      margin={44}
      metrics={metrics}
      size={300}
      {...(reducedMotion === true && instantEnter)}
    >
      <RadarGrid />
      <RadarAxis />
      <RadarLabels />
      {campaigns.map(({ label }, index) => (
        <RadarArea index={index} key={label} />
      ))}
    </RadarChart>
  );
}

function RingChartDemo() {
  const reducedMotion = useReducedMotion();

  return (
    <RingChart
      baseInnerRadius={44}
      data={channels}
      ringGap={4}
      size={192}
      strokeWidth={8}
      {...(reducedMotion === true && instantEnter)}
    >
      {channels.map(({ label }, index) => (
        <Ring index={index} key={label} />
      ))}
      <RingCenter
        defaultLabel="Sessions"
        labelClassName="text-xs"
        valueClassName="text-lg"
      />
    </RingChart>
  );
}

function ScatterChartDemo() {
  return (
    <ScatterChart aspectRatio="364 / 192" data={scatter} margin={margin}>
      <Grid horizontal />
      <Scatter dataKey="sessions" />
      <Scatter dataKey="conversions" />
      <XAxis />
    </ScatterChart>
  );
}

function SparklineDemo() {
  return (
    <div className="flex w-full items-center gap-6">
      <div className="flex shrink-0 flex-col">
        <span className="text-xs text-foreground-muted">Signups</span>
        <span className="text-2xl font-semibold tabular-nums">1,284</span>
      </div>
      <div className="min-w-0 flex-1">
        <AreaSparkline data={trend} dataKey="value" height={48} />
      </div>
    </div>
  );
}

function SunburstChartDemo() {
  return (
    <SunburstChart data={revenueTree} size={300}>
      {arcs.map((arc) => (
        <SunburstSegment index={arc.arcIndex} key={arc.id} />
      ))}
      <SunburstCenter />
    </SunburstChart>
  );
}

const demos = new Map<string, React.ComponentType>(
  Object.entries({
    "area-chart": AreaChartDemo,
    "bar-chart": BarChartDemo,
    "candlestick-chart": CandlestickChartDemo,
    "composed-chart": ComposedChartDemo,
    "funnel-chart": FunnelChartDemo,
    "gauge-chart": GaugeDemo,
    "heatmap-chart": HeatmapChartDemo,
    "line-chart": LineChartDemo,
    "pie-chart": PieChartDemo,
    "radar-chart": RadarChartDemo,
    "ring-chart": RingChartDemo,
    "scatter-chart": ScatterChartDemo,
    sparkline: SparklineDemo,
    "sunburst-chart": SunburstChartDemo,
  })
);

export function ChartDemo({ slug }: { slug: string }) {
  const Demo = demos.get(slug);

  return Demo ? (
    <div className="flex w-full min-w-0 items-center justify-center *:max-w-full">
      {createElement(Demo)}
    </div>
  ) : null;
}

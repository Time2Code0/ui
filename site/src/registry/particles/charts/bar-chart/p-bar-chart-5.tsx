"use client";

import type { ChartDatum } from "@/registry/charts/chart-utils/chart-data";

import { useEffect } from "react";
import { createPortal } from "react-dom";

import { motion, useSpring } from "motion/react";

import { Bar } from "@/registry/charts/bar-chart/bar";
import { BarChart } from "@/registry/charts/bar-chart/bar-chart";
import {
  BarDepthBack,
  BarDepthFront,
} from "@/registry/charts/bar-chart/bar-depth";
import { BarXAxis } from "@/registry/charts/bar-chart/bar-x-axis";
import {
  useChart,
  useChartPortalContainer,
} from "@/registry/charts/chart-core/chart-context";
import { Grid } from "@/registry/charts/chart-grid/grid";
import { ChartTooltip } from "@/registry/charts/chart-tooltip/chart-tooltip";
import { isNumber, isObject } from "@/registry/charts/chart-utils/type-guards";

const barData = [
  { desktop: 186, month: "Jan" },
  { desktop: 305, month: "Feb" },
  { desktop: 237, month: "Mar" },
  { desktop: 73, month: "Apr" },
  { desktop: 209, month: "May" },
  { desktop: 214, month: "Jun" },
];

function AnimatedBarLine({
  barX,
  barTopY,
  barBottomY,
  width,
  isHovered,
}: {
  barX: number;
  barTopY: number;
  barBottomY: number;
  width: number;
  isHovered: boolean;
}) {
  const animatedY = useSpring(barBottomY, { damping: 30, stiffness: 300 });
  const animatedOpacity = useSpring(0, { damping: 30, stiffness: 300 });

  useEffect(() => {
    animatedY.set(isHovered ? barTopY : barBottomY);
    animatedOpacity.set(isHovered ? 1 : 0);
  }, [isHovered, barTopY, barBottomY, animatedY, animatedOpacity]);

  return (
    <motion.rect
      fill="var(--color-foreground)"
      height={2}
      style={{ opacity: animatedOpacity, y: animatedY }}
      width={width}
      x={barX}
    />
  );
}

function BarLineIndicator({
  data,
  valueKey,
  valueKeys,
  xKey,
  stacked = false,
}: {
  data: ChartDatum[];
  valueKey?: string;
  valueKeys?: string[];
  xKey: string;
  stacked?: boolean;
}) {
  const {
    barScale,
    bandWidth,
    innerHeight,
    margin,
    containerRef,
    hoveredBarIndex,
    yScale,
  } = useChart();

  const container = useChartPortalContainer(containerRef);

  if (!(container && bandWidth !== undefined && bandWidth !== 0 && barScale)) {
    return null;
  }

  const keys =
    valueKeys ?? (valueKey !== undefined && valueKey !== "" ? [valueKey] : []);

  if (keys.length === 0) {
    return null;
  }

  return createPortal(
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-50 overflow-visible"
      height="100%"
      width="100%"
    >
      <g transform={`translate(${margin.left},${margin.top})`}>
        {data.flatMap((d, i) => {
          const xValue = d[xKey];
          const category = isObject(xValue) ? "" : String(xValue);
          const groupX = barScale(category) ?? 0;
          const isHovered = hoveredBarIndex === i;

          if (stacked) {
            const total = keys.reduce(
              (sum, key) => sum + (Number(d[key]) || 0),
              0
            );

            return [
              <AnimatedBarLine
                barBottomY={innerHeight}
                barTopY={yScale(total) ?? innerHeight}
                barX={groupX}
                isHovered={isHovered}
                key={category}
                width={bandWidth}
              />,
            ];
          }

          const barCount = keys.length;
          const individualBarWidth = bandWidth / barCount;

          return keys.map((key, barIndex) => {
            const yVal = d[key];

            const barTopY = isNumber(yVal)
              ? (yScale(yVal) ?? innerHeight)
              : innerHeight;

            return (
              <AnimatedBarLine
                barBottomY={innerHeight}
                barTopY={barTopY}
                barX={groupX + barIndex * individualBarWidth}
                isHovered={isHovered}
                key={`${category}-${key}`}
                width={individualBarWidth}
              />
            );
          });
        })}
      </g>
    </svg>,
    container
  );
}

export function Particle() {
  return (
    <BarChart
      data={barData}
      margin={{ bottom: 40, left: 8, right: 8, top: 20 }}
      xDataKey="month"
    >
      <Grid horizontal />
      <BarDepthBack color="var(--color-chart-1)" dataKey="desktop" />
      <Bar dataKey="desktop" fill="var(--color-chart-1)" perspective />
      <BarDepthFront dataKey="desktop" />
      <BarXAxis />
      <ChartTooltip showCrosshair={false} showDots={false} />
      <BarLineIndicator data={barData} valueKey="desktop" xKey="month" />
    </BarChart>
  );
}

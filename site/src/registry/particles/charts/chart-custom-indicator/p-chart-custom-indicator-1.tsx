"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";

import { motion, useSpring } from "motion/react";

import { Bar } from "@/registry/charts/bar-chart/bar";
import { BarChart } from "@/registry/charts/bar-chart/bar-chart";
import { BarXAxis } from "@/registry/charts/bar-chart/bar-x-axis";
import {
  useChart,
  useChartPortalContainer,
} from "@/registry/charts/chart-core/chart-context";
import { LinearGradient } from "@/registry/charts/chart-gradients/gradients";
import { Grid } from "@/registry/charts/chart-grid/grid";
import { PatternLines } from "@/registry/charts/chart-patterns/visx-pattern";
import { ChartTooltip } from "@/registry/charts/chart-tooltip/chart-tooltip";

const chartData = [
  { cost: 8000, month: "Jan", revenue: 12_000 },
  { cost: 10_200, month: "Feb", revenue: 15_500 },
  { cost: 7500, month: "Mar", revenue: 11_000 },
  { cost: 12_000, month: "Apr", revenue: 18_500 },
  { cost: 11_500, month: "May", revenue: 16_800 },
  { cost: 14_000, month: "Jun", revenue: 21_200 },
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
      style={{
        opacity: animatedOpacity,
        y: animatedY,
      }}
      width={width}
      x={barX}
    />
  );
}

function BarHorizontalLineIndicator({
  data,
  dataKeys,
}: {
  data: { month: string; revenue: number; cost: number }[];
  dataKeys: ("revenue" | "cost")[];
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

  const barCount = dataKeys.length;
  const individualBarWidth = bandWidth / barCount;

  return createPortal(
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-50"
      height="100%"
      width="100%"
    >
      <g transform={`translate(${margin.left},${margin.top})`}>
        {data.map((d, i) => {
          const groupX = barScale(d.month) ?? 0;
          const isHovered = hoveredBarIndex === i;

          return dataKeys.map((dataKey, barIndex) => {
            const value = d[dataKey];
            const barTopY = yScale(value) ?? innerHeight;
            const barX = groupX + barIndex * individualBarWidth;

            return (
              <AnimatedBarLine
                barBottomY={innerHeight}
                barTopY={barTopY}
                barX={barX}
                isHovered={isHovered}
                key={`${d.month}-${dataKey}`}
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
    <div className="w-full">
      <BarChart barGap={0} data={chartData} xDataKey="month">
        <LinearGradient
          from="var(--color-chart-3)"
          id="customIndicatorGradient"
          to="transparent"
        />
        <PatternLines
          height={6}
          id="diagonalPattern"
          orientation={["diagonal"]}
          stroke="var(--color-chart-4)"
          strokeWidth={1.5}
          width={6}
        />
        <Grid horizontal />
        <Bar
          dataKey="revenue"
          fill="url(#customIndicatorGradient)"
          groupGap={0}
          lineCap="butt"
          stroke="var(--color-chart-3)"
        />
        <Bar
          dataKey="cost"
          fill="url(#diagonalPattern)"
          groupGap={0}
          lineCap="butt"
          stroke="var(--color-chart-4)"
        />
        <BarXAxis />
        <ChartTooltip showCrosshair={false} showDots={false} />
        <BarHorizontalLineIndicator
          data={chartData}
          dataKeys={["revenue", "cost"]}
        />
      </BarChart>
    </div>
  );
}

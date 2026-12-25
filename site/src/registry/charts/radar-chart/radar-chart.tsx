"use client";

import type { Transition } from "motion/react";
import type { ReactNode } from "react";
import type {
  RadarContextValue,
  RadarData,
  RadarMetric,
} from "./radar-context";

import { useCallback, useState } from "react";

import { cn } from "cn";
import { scaleLinear } from "d3-scale";

import { ParentSize } from "../chart-utils/parent-size";
import { defaultRadarColors, RadarProvider } from "./radar-context";

export interface RadarChartProps {
  /** Enable animations. @default true */
  animate?: boolean;
  /** Child components (RadarGrid, RadarAxis, RadarLabels, RadarArea) */
  children: ReactNode;
  /** Additional class name for the container */
  className?: string;
  /** Data array - each item represents a data series (polygon) */
  data: RadarData[];
  /** Enter animation budget in ms. @default 1100 */
  enterDurationMs?: number;
  /** Motion enter transition (spring or cubic-bezier tween). */
  enterTransition?: Transition;
  /** Controlled hover state - index of hovered area */
  hoveredIndex?: number | null;
  /** Number of concentric grid circles. @default 5 */
  levels?: number;
  /** Margin around the chart. @default 60 */
  margin?: number;
  /** Metrics to display on the radar */
  metrics: RadarMetric[];
  motionReplayKey?: string;
  /** Callback when hover state changes */
  onHoverChange?: (index: number | null) => void;
  /** Chart size in pixels. If not provided, uses parent container size */
  size?: number;
  /** Scales stagger timing (1 = default). */
  staggerScale?: number;
}

interface RadarChartInnerProps {
  animate: boolean;
  children: ReactNode;
  data: RadarData[];
  enterDurationMs: number;
  enterTransition?: Transition;
  height: number;
  hoveredIndexProp?: number | null;
  levels: number;
  margin: number;
  metrics: RadarMetric[];
  motionReplayKey: string;
  onHoverChange?: (index: number | null) => void;
  staggerScale: number;
  width: number;
}

function RadarChartInner({
  width,
  height,
  data,
  metrics,
  levels,
  margin,
  animate,
  enterDurationMs,
  staggerScale,
  enterTransition,
  motionReplayKey,
  children,
  hoveredIndexProp,
  onHoverChange,
}: RadarChartInnerProps) {
  const [internalHoveredIndex, setInternalHoveredIndex] = useState<
    number | null
  >(null);

  const isControlled = hoveredIndexProp !== undefined;
  const hoveredIndex = isControlled ? hoveredIndexProp : internalHoveredIndex;

  const setHoveredIndex = useCallback(
    (index: number | null) => {
      if (isControlled) {
        onHoverChange?.(index);
      } else {
        setInternalHoveredIndex(index);
      }
    },
    [isControlled, onHoverChange]
  );

  const size = Math.min(width, height);
  const radius = (size - margin * 2) / 2;

  const yScale = useCallback(
    (value: number) => {
      const scale = scaleLinear().domain([0, 100]).range([0, radius]);

      return scale(value) ?? 0;
    },
    [radius]
  );

  const getAngle = useCallback(
    (metricIndex: number) => {
      const step = (Math.PI * 2) / metrics.length;
      const angleOffset = -Math.PI / 2;

      return metricIndex * step + angleOffset;
    },
    [metrics.length]
  );

  const getPointPosition = useCallback(
    (metricIndex: number, value: number) => {
      const angle = getAngle(metricIndex);
      const r = yScale(value);

      return {
        x: r * Math.cos(angle),
        y: r * Math.sin(angle),
      };
    },
    [getAngle, yScale]
  );

  const getColor = useCallback(
    (index: number) => {
      const item = data[index];

      if (item?.color !== undefined && item.color !== "") {
        return item.color;
      }

      return (
        defaultRadarColors[index % defaultRadarColors.length] ??
        defaultRadarColors[0]
      );
    },
    [data]
  );

  if (size < 10) {
    return null;
  }

  const contextValue: RadarContextValue = {
    animate,
    data,
    enterDurationMs,
    enterTransition,
    getAngle,
    getColor,
    getPointPosition,
    hoveredIndex,
    levels,
    metrics,
    motionReplayKey,
    radius,
    setHoveredIndex,
    size,
    staggerScale,
    yScale,
  };

  return (
    <RadarProvider value={contextValue}>
      <svg
        aria-hidden="true"
        height={size}
        className="overflow-visible"
        width={size}
      >
        <g transform={`translate(${size / 2}, ${size / 2})`}>{children}</g>
      </svg>
    </RadarProvider>
  );
}

export function RadarChart({
  data,
  metrics,
  size: fixedSize,
  levels = 5,
  margin = 60,
  animate = true,
  enterDurationMs = 1100,
  staggerScale = 1,
  enterTransition,
  motionReplayKey = "",
  className = "",
  hoveredIndex,
  onHoverChange,
  children,
}: RadarChartProps) {
  if (fixedSize !== undefined && fixedSize !== 0) {
    const sizeStyle: React.CSSProperties &
      Record<`--${string}`, string | number> = {
      "--chart-height": `${fixedSize}px`,
      "--chart-width": `${fixedSize}px`,
    };

    return (
      <div
        className={cn(
          "relative flex h-(--chart-height) w-(--chart-width) items-center justify-center",
          className
        )}
        style={sizeStyle}
      >
        <RadarChartInner
          animate={animate}
          data={data}
          enterDurationMs={enterDurationMs}
          enterTransition={enterTransition}
          height={fixedSize}
          hoveredIndexProp={hoveredIndex}
          levels={levels}
          margin={margin}
          metrics={metrics}
          motionReplayKey={motionReplayKey}
          onHoverChange={onHoverChange}
          staggerScale={staggerScale}
          width={fixedSize}
        >
          {children}
        </RadarChartInner>
      </div>
    );
  }

  return (
    <div className={cn("relative aspect-square w-full", className)}>
      <ParentSize debounceTime={10}>
        {({ width, height }) => (
          <RadarChartInner
            animate={animate}
            data={data}
            enterDurationMs={enterDurationMs}
            enterTransition={enterTransition}
            height={height}
            hoveredIndexProp={hoveredIndex}
            levels={levels}
            margin={margin}
            metrics={metrics}
            motionReplayKey={motionReplayKey}
            onHoverChange={onHoverChange}
            staggerScale={staggerScale}
            width={width}
          >
            {children}
          </RadarChartInner>
        )}
      </ParentSize>
    </div>
  );
}

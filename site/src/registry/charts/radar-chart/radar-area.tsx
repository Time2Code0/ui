"use client";

import type { MotionValue } from "motion/react";

import { memo, useMemo } from "react";

import { cn } from "cn";
import { motion, useTransform } from "motion/react";

import { useEnterComplete } from "../chart-utils/use-enter-complete";
import { useMountProgress } from "../chart-utils/use-mount-progress";
import { radarCssVars, useRadarHover, useRadarStable } from "./radar-context";

export interface RadarAreaProps {
  /** Additional class name */
  className?: string;
  /** Optional color override */
  color?: string;
  /** Index of this area in the data array */
  index: number;
  /** Show glow effect on hover. @default true */
  showGlow?: boolean;
  /** Show data point circles. @default true */
  showPoints?: boolean;
  /** Show stroke outline on the polygon. @default true */
  showStroke?: boolean;
}

function getStrokeWidth(isHovered: boolean) {
  return isHovered ? 3 : 2;
}

function positionsToPath(positions: { x: number; y: number }[]) {
  if (positions.length === 0) {
    return "";
  }

  return `M ${positions.map((p) => `${p.x},${p.y}`).join(" L ")} Z`;
}

const RadarPoint = memo(
  ({
    mountProgress,
    target,
    color,
    isHovered,
    metricKey,
    enterComplete,
  }: {
    mountProgress: MotionValue<number>;
    target: { x: number; y: number };
    color: string;
    isHovered: boolean;
    metricKey: string;
    enterComplete: boolean;
  }) => {
    const cx = useTransform(mountProgress, (t) => target.x * t);
    const cy = useTransform(mountProgress, (t) => target.y * t);

    if (enterComplete) {
      return (
        <circle
          cx={target.x}
          cy={target.y}
          fill={color}
          key={metricKey}
          r={isHovered ? 6 : 4}
          stroke={radarCssVars.background}
          strokeWidth={2}
        />
      );
    }

    return (
      <motion.circle
        cx={cx}
        cy={cy}
        fill={color}
        key={metricKey}
        r={isHovered ? 6 : 4}
        stroke={radarCssVars.background}
        strokeWidth={2}
        transition={{
          r: { damping: 20, stiffness: 300, type: "spring" },
        }}
      />
    );
  }
);

RadarPoint.displayName = "RadarPoint";

function RadarPolygon({
  color,
  enterComplete,
  isHovered,
  pathD,
  showGlow = true,
  showStroke = true,
  staticPath,
}: Pick<RadarAreaProps, "showGlow" | "showStroke"> & {
  color: string;
  enterComplete: boolean;
  isHovered: boolean;
  pathD: MotionValue<string>;
  staticPath: string;
}) {
  const fillOpacity = isHovered ? 0.35 : 0.15;
  const stroke = showStroke ? color : "none";
  const strokeWidth = showStroke ? getStrokeWidth(isHovered) : 0;

  const filter =
    showGlow && isHovered ? `drop-shadow(0 0 12px ${color})` : "none";

  if (enterComplete) {
    return (
      <path
        d={staticPath}
        fill={color}
        fillOpacity={fillOpacity}
        filter={filter}
        stroke={stroke}
        strokeLinejoin="round"
        strokeWidth={strokeWidth}
      />
    );
  }

  return (
    <motion.path
      animate={{ fillOpacity, strokeWidth }}
      d={pathD}
      fill={color}
      initial={false}
      stroke={stroke}
      strokeLinejoin="round"
      style={{ filter }}
      transition={{
        fillOpacity: { duration: 0.2 },
        strokeWidth: { duration: 0.2 },
      }}
    />
  );
}

export const RadarArea = memo(
  ({
    index,
    color: colorProp,
    showPoints = true,
    showStroke,
    showGlow,
    className = "",
  }: RadarAreaProps) => {
    const {
      data,
      metrics,
      levels,
      animate,
      enterDurationMs,
      staggerScale,
      enterTransition,
      motionReplayKey,
      getColor,
      getPointPosition,
    } = useRadarStable();

    const { hoveredIndex, setHoveredIndex } = useRadarHover();

    const durationFactor = enterDurationMs / 1100;
    const areaData = data[index];

    const targetPositions = useMemo(() => {
      if (!areaData) {
        return metrics.map(() => ({ x: 0, y: 0 }));
      }

      return metrics.map((metric, i) => {
        const value = areaData.values[metric.key] ?? 0;

        return getPointPosition(i, value);
      });
    }, [metrics, areaData, getPointPosition]);

    const staticPath = useMemo(
      () => positionsToPath(targetPositions),
      [targetPositions]
    );

    const gridStagger = 0.08 * staggerScale * durationFactor;
    const campaignBaseDelay = (levels * gridStagger + 0.2) * durationFactor;
    const campaignStagger = 0.15 * staggerScale * durationFactor;
    const animationDelay = campaignBaseDelay + index * campaignStagger;

    const mountProgress = useMountProgress(
      enterTransition,
      animationDelay,
      `${motionReplayKey}-${index}`
    );

    const enterComplete = useEnterComplete(mountProgress);

    const animatedPositions = useTransform(mountProgress, (t) =>
      targetPositions.map((p) => ({ x: p.x * t, y: p.y * t }))
    );

    const pathD = useTransform(animatedPositions, positionsToPath);

    if (!areaData) {
      return null;
    }

    const color = colorProp ?? getColor(index);
    const isHovered = hoveredIndex === index;
    const isOtherHovered = hoveredIndex !== null && hoveredIndex !== index;

    return (
      <motion.g
        animate={{
          opacity: isOtherHovered ? 0.3 : 1,
          scale: isHovered ? 1.05 : 1,
        }}
        className={cn("cursor-pointer", className)}
        initial={{ opacity: animate ? 0 : 1 }}
        onMouseEnter={() => {
          setHoveredIndex(index);
        }}
        onMouseLeave={() => {
          setHoveredIndex(null);
        }}
        style={{ transformOrigin: "0px 0px" }}
        transition={{
          opacity: { duration: 0.15 },
          scale: { damping: 25, stiffness: 400, type: "spring" },
        }}
      >
        <RadarPolygon
          color={color}
          enterComplete={enterComplete}
          isHovered={isHovered}
          pathD={pathD}
          showGlow={showGlow}
          showStroke={showStroke}
          staticPath={staticPath}
        />

        {showPoints &&
          metrics.map((metric, i) => {
            const target = targetPositions[i];

            if (!target) {
              return null;
            }

            return (
              <RadarPoint
                color={color}
                enterComplete={enterComplete}
                isHovered={isHovered}
                key={metric.key}
                metricKey={metric.key}
                mountProgress={mountProgress}
                target={target}
              />
            );
          })}
      </motion.g>
    );
  }
);

RadarArea.displayName = "RadarArea";

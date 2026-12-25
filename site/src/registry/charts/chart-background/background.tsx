"use client";

import type {
  PatternPresetId,
  PatternPresetOptions,
} from "../chart-patterns/pattern-preset";

import { useId } from "react";

import { motion } from "motion/react";

import { useChartStable } from "../chart-core/chart-context";
import { EdgeFadeMask } from "../chart-core/edge-fade-mask";
import { renderPatternPreset } from "../chart-patterns/pattern-preset";

export type BackgroundPatternPreset = PatternPresetId;

export interface BackgroundProps extends PatternPresetOptions {
  /** Pattern stroke color. @default color-mix(in oklab, var(--color-foreground) 10%, transparent) */
  color?: string;
  /** Fade pattern at the left and right chart edges. @default true */
  fadeHorizontal?: boolean;
  /** Horizontal fade zone as % of plot width per edge. @default 10 */
  fadeHorizontalLength?: number;
  /** Fade pattern at the top and bottom chart edges. @default true */
  fadeVertical?: boolean;
  /** Vertical fade zone as % of plot height per edge. @default 10 */
  fadeVerticalLength?: number;
  /** Pattern fill opacity. @default 1 */
  opacity?: number;
  /** Pattern preset. `"none"` renders nothing. @default "diagonal" */
  pattern?: BackgroundPatternPreset;
  /** Apply the pattern texture to the plot area. @default true */
  showFill?: boolean;
}

const ENTER_FADE_TRANSITION = { duration: 0.42, ease: "easeOut" } as const;

function resolveFadeMaskId(id: string, fadeX: boolean, fadeY: boolean) {
  if (fadeX && fadeY) {
    return id;
  }

  if (fadeX) {
    return `${id}-h`;
  }

  return fadeY ? `${id}-v` : null;
}

function BackgroundFadeMasks({
  fadeHorizontal,
  fadeHorizontalLength,
  fadeVertical,
  fadeVerticalLength,
  id,
}: Pick<BackgroundProps, "fadeHorizontalLength" | "fadeVerticalLength"> & {
  fadeHorizontal: boolean;
  fadeVertical: boolean;
  id: string;
}) {
  const { innerHeight, innerWidth } = useChartStable();

  return (
    <>
      {fadeHorizontal ? (
        <EdgeFadeMask
          axis="x"
          height={innerHeight}
          id={`${id}-h`}
          length={fadeHorizontalLength}
          width={innerWidth}
        />
      ) : null}
      {fadeVertical ? (
        <EdgeFadeMask
          axis="y"
          height={innerHeight}
          id={`${id}-v`}
          length={fadeVerticalLength}
          width={innerWidth}
        />
      ) : null}
      {fadeHorizontal && fadeVertical ? (
        <mask id={id}>
          <g mask={`url(#${id}-h)`}>
            <rect
              fill={`url(#${id}-v-gradient)`}
              height={innerHeight}
              width={innerWidth}
              x={0}
              y={0}
            />
          </g>
        </mask>
      ) : null}
    </>
  );
}

/** Plot-area pattern fill for charts without a grid. Renders behind series layers. */
export function Background({
  pattern = "diagonal",
  color = "color-mix(in oklab, var(--color-foreground) 10%, transparent)",
  scale = 1,
  strokeWidth,
  radius,
  complement,
  fill,
  dotFill,
  tileBackground,
  showFill = true,
  opacity = 1,
  fadeHorizontal = true,
  fadeVertical = true,
  fadeHorizontalLength,
  fadeVerticalLength,
}: BackgroundProps) {
  const { innerWidth, innerHeight, isLoaded, enterTransition } =
    useChartStable();

  const uniqueId = useId();
  const patternId = `chart-background-${uniqueId.replaceAll(":", "")}`;

  if (pattern === "none" || !showFill || innerWidth <= 0 || innerHeight <= 0) {
    return null;
  }

  const patternNode = renderPatternPreset(pattern, patternId, {
    color,
    complement,
    dotFill,
    fill,
    radius,
    scale,
    strokeWidth,
    tileBackground,
  });

  if (!patternNode) {
    return null;
  }

  const fadeId = `chart-background-fade-${uniqueId.replaceAll(":", "")}`;
  const fadeMaskId = resolveFadeMaskId(fadeId, fadeHorizontal, fadeVertical);

  return (
    <g aria-hidden="true" data-slot="chart-background">
      <defs>
        <BackgroundFadeMasks
          fadeHorizontal={fadeHorizontal}
          fadeHorizontalLength={fadeHorizontalLength}
          fadeVertical={fadeVertical}
          fadeVerticalLength={fadeVerticalLength}
          id={fadeId}
        />
        {patternNode}
      </defs>
      <motion.rect
        animate={{ opacity: isLoaded ? opacity : 0 }}
        fill={`url(#${patternId})`}
        height={innerHeight}
        initial={{ opacity: 0 }}
        mask={fadeMaskId === null ? undefined : `url(#${fadeMaskId})`}
        transition={
          isLoaded
            ? (enterTransition ?? ENTER_FADE_TRANSITION)
            : { duration: 0 }
        }
        width={innerWidth}
        x={0}
        y={0}
      />
    </g>
  );
}

Background.displayName = "Background";

"use client";

import type { HeatmapLevelStyle, HeatmapLevelStyles } from "./heatmap-colors";

import { memo, useCallback } from "react";

import { cn } from "cn";
import { motion } from "motion/react";

import { renderPatternPreset } from "../chart-patterns/pattern-preset";
import { HEATMAP_INACTIVE_TRANSITION } from "./heatmap-animation";
import {
  defaultHeatmapColorScale,
  heatmapLevelPatternId,
  heatmapLevelPatternRenderOptions,
  isHeatmapLevelPattern,
  levelStylesFromColors,
} from "./heatmap-colors";
import { useHeatmapInteractionOptional } from "./heatmap-context";
import {
  buildHeatmapLegendGradient,
  getHeatmapContributionLevel,
  isHeatmapHoverEffectEnabled,
  resolveHeatmapHoverStyle,
} from "./heatmap-utils";

export const HEATMAP_LEGEND_LEVELS = [0, 1, 2, 3, 4] as const;

const HEATMAP_INACTIVE_OPACITY = 0.3;
/** Smooth tween for inactive opacity + scale on hover. */

export type HeatmapLegendVariant = "swatches" | "gradient";

export interface HeatmapLegendProps {
  /** Scale for the highlighted swatch while interacting. @default 1 */
  activeScale?: number;
  /** Horizontal alignment within the legend cell. @default "end" */
  align?: "start" | "center" | "end";
  /** Swatch size in pixels. @default 11 */
  cellSize?: number;
  /** Additional class name for the legend wrapper */
  className?: string;
  /** Override the default color scale (used when `levelStyles` is omitted). */
  colorScale?: (count: number | null | undefined) => string;
  /** Corner radius for swatches. @default 2 */
  cornerRadius?: number;
  /** Font size in pixels for side labels. */
  fontSize?: number;
  /** Gap between swatches. @default 2 */
  gap?: number;
  /** Gradient bar width in swatch units when `variant="gradient"`. @default 5 */
  gradientSpan?: number;
  /** Opacity for inactive swatches while interacting. @default 0.3 */
  inactiveOpacity?: number;
  /** Scale for inactive swatches while interacting. @default 1 */
  inactiveScale?: number;
  /** Sync dimming with chart hover. Defaults to `true` inside `HeatmapInteractionProvider`. */
  interactive?: boolean;
  /** Additional class name for less/more labels. */
  labelClassName?: string;
  /** Side label before the swatches. @default "Less" */
  lessLabel?: string;
  /** Shared level styles for cells and legend swatches. */
  levelStyles?: HeatmapLevelStyles;
  /** Side label after the swatches. @default "More" */
  moreLabel?: string;
  /** Legend layout — discrete swatches or a continuous gradient bar. @default "swatches" */
  variant?: HeatmapLegendVariant;
}

const LEGEND_ALIGN_CLASSES = {
  center: "justify-center",
  end: "justify-end",
  start: "justify-start",
} as const;

const NO_INTERACTION: Partial<
  NonNullable<ReturnType<typeof useHeatmapInteractionOptional>>
> = {};

function levelStylesFromScale(
  colorScale: NonNullable<HeatmapLegendProps["colorScale"]>
) {
  return levelStylesFromColors([
    colorScale(0),
    colorScale(1),
    colorScale(2),
    colorScale(3),
    colorScale(4),
  ]);
}

function HeatmapLegendSwatches({
  activeScale,
  cellSize,
  cornerRadius,
  highlightedLevel,
  inactiveOpacity,
  inactiveScale,
  isDimming,
  isInteractive,
  levelStyles,
  onEnter,
  onLeave,
}: HeatmapLegendLevelsProps) {
  return (
    <div className="flex items-center gap-(--chart-gap)">
      {HEATMAP_LEGEND_LEVELS.map((level) => {
        const isHighlighted = highlightedLevel === level;

        const { opacity, scale } = resolveHeatmapHoverStyle(
          isHighlighted,
          isDimming && !isHighlighted,
          { activeScale, inactiveOpacity, inactiveScale }
        );

        return (
          <motion.span
            animate={{ opacity, scale }}
            aria-hidden="true"
            className={cn(
              "block shrink-0 leading-none",
              isInteractive && "cursor-pointer"
            )}
            initial={{ opacity: 1, scale: 1 }}
            key={level}
            onPointerEnter={() => {
              onEnter(level);
            }}
            onPointerLeave={onLeave}
            transition={HEATMAP_INACTIVE_TRANSITION}
          >
            <HeatmapLegendSwatch
              cellSize={cellSize}
              cornerRadius={cornerRadius}
              level={level}
              levelStyle={levelStyles[level]}
            />
          </motion.span>
        );
      })}
    </div>
  );
}

function useLegendInteraction({
  activeScale = 1,
  inactiveOpacity = HEATMAP_INACTIVE_OPACITY,
  inactiveScale = 1,
  interactive,
}: Pick<
  HeatmapLegendProps,
  "activeScale" | "inactiveOpacity" | "inactiveScale" | "interactive"
>) {
  const interaction = useHeatmapInteractionOptional();
  const isInteractive = interactive ?? interaction !== null;

  const {
    hoveredLegendLevel = null,
    setHoveredCell,
    setHoveredLegendLevel,
    setTooltipData,
    tooltipData = null,
  } = interaction ?? NO_INTERACTION;

  const highlightedLevel =
    hoveredLegendLevel ??
    (tooltipData ? getHeatmapContributionLevel(tooltipData.count) : null);

  const inactiveEnabled = isHeatmapHoverEffectEnabled({
    activeScale,
    inactiveOpacity,
    inactiveScale,
  });

  const isDimming =
    isInteractive && highlightedLevel !== null && inactiveEnabled;

  const handleLegendEnter = useCallback(
    (level: number) => {
      if (!isInteractive) {
        return;
      }

      setHoveredLegendLevel?.(level);
      setHoveredCell?.(null);
      setTooltipData?.(null);
    },
    [isInteractive, setHoveredCell, setHoveredLegendLevel, setTooltipData]
  );

  const handleLegendLeave = useCallback(() => {
    if (!isInteractive) {
      return;
    }

    setHoveredLegendLevel?.(null);
  }, [isInteractive, setHoveredLegendLevel]);

  return {
    activeScale,
    highlightedLevel,
    inactiveOpacity,
    inactiveScale,
    isDimming,
    isInteractive,
    onEnter: handleLegendEnter,
    onLeave: handleLegendLeave,
  };
}

export const HeatmapLegend = memo(
  ({
    lessLabel = "Less",
    moreLabel = "More",
    cellSize = 11,
    gap = 2,
    cornerRadius = 2,
    align = "end",
    variant = "swatches",
    gradientSpan = 5,
    fontSize,
    labelClassName,
    levelStyles: levelStylesProp,
    colorScale = defaultHeatmapColorScale,
    inactiveOpacity,
    inactiveScale,
    activeScale,
    interactive,
    className,
  }: HeatmapLegendProps) => {
    const levelStyles = levelStylesProp ?? levelStylesFromScale(colorScale);

    const interactionProps = useLegendInteraction({
      activeScale,
      inactiveOpacity,
      inactiveScale,
      interactive,
    });

    const levelProps = {
      ...interactionProps,
      cellSize,
      cornerRadius,
      levelStyles,
    };

    const legendStyle: React.CSSProperties &
      Record<`--${string}`, string | number> = {
      "--chart-font-size":
        fontSize === undefined ? "var(--text-xs)" : `${fontSize}px`,
      "--chart-gap": `${gap}px`,
    };

    return (
      <div
        className={cn(
          "flex w-full items-center gap-1.5 text-(length:--chart-font-size)/(--text-xs--line-height) text-foreground-muted",
          LEGEND_ALIGN_CLASSES[align],
          className
        )}
        style={legendStyle}
      >
        <span className={labelClassName}>{lessLabel}</span>
        {variant === "gradient" ? (
          <HeatmapLegendGradient
            {...levelProps}
            gap={gap}
            gradientSpan={gradientSpan}
            levels={HEATMAP_LEGEND_LEVELS}
          />
        ) : (
          <HeatmapLegendSwatches {...levelProps} />
        )}
        <span className={labelClassName}>{moreLabel}</span>
      </div>
    );
  }
);

HeatmapLegend.displayName = "HeatmapLegend";

interface HeatmapLegendLevelsProps {
  activeScale: number;
  cellSize: number;
  cornerRadius: number;
  highlightedLevel: number | null;
  inactiveOpacity: number;
  inactiveScale: number;
  isDimming: boolean;
  isInteractive: boolean;
  levelStyles: HeatmapLevelStyles;
  onEnter: (level: number) => void;
  onLeave: () => void;
}

interface HeatmapLegendGradientProps extends HeatmapLegendLevelsProps {
  gap: number;
  gradientSpan: number;
  levels: readonly number[];
}

const HeatmapLegendGradient = memo(
  ({
    levels,
    levelStyles,
    cellSize,
    gap,
    cornerRadius,
    gradientSpan,
    highlightedLevel,
    isDimming,
    inactiveOpacity,
    inactiveScale,
    activeScale,
    isInteractive,
    onEnter,
    onLeave,
  }: HeatmapLegendGradientProps) => {
    const barWidth = gradientSpan * cellSize + (gradientSpan - 1) * gap;
    const barHeight = cellSize;
    const pillRadius = Math.min(cornerRadius, barHeight / 2);
    const segmentWidth = barWidth / levels.length;
    const gradient = buildHeatmapLegendGradient(levelStyles);

    const sizeStyle: React.CSSProperties &
      Record<`--${string}`, string | number> = {
      "--chart-gradient": gradient,
      "--chart-height": `${barHeight}px`,
      "--chart-radius": `${pillRadius}px`,
      "--chart-width": `${barWidth}px`,
    };

    return (
      <div
        className="relative h-(--chart-height) w-(--chart-width) shrink-0"
        style={sizeStyle}
      >
        <motion.div
          animate={{
            opacity:
              isDimming && highlightedLevel === null ? inactiveOpacity : 1,
            scale: 1,
          }}
          aria-hidden="true"
          className="absolute inset-0 rounded-(--chart-radius) bg-(image:--chart-gradient)"
          initial={{ opacity: 1, scale: 1 }}
          transition={HEATMAP_INACTIVE_TRANSITION}
        />
        {levels.map((level, index) => {
          const isHighlighted = highlightedLevel === level;
          const isDimmed = isDimming && !isHighlighted;

          const hoverStyle = resolveHeatmapHoverStyle(isHighlighted, isDimmed, {
            activeScale,
            inactiveOpacity,
            inactiveScale,
          });

          return (
            <motion.span
              animate={{
                opacity: hoverStyle.opacity,
                scale: hoverStyle.scale,
              }}
              className={cn(
                "absolute top-0 block",
                isInteractive && "cursor-pointer"
              )}
              initial={{ opacity: 1, scale: 1 }}
              key={level}
              onPointerEnter={() => {
                onEnter(level);
              }}
              onPointerLeave={onLeave}
              style={{
                height: barHeight,
                left: index * segmentWidth,
                transformOrigin: "center center",
                width: segmentWidth,
              }}
              transition={HEATMAP_INACTIVE_TRANSITION}
            />
          );
        })}
      </div>
    );
  }
);

HeatmapLegendGradient.displayName = "HeatmapLegendGradient";

const HeatmapLegendSwatch = memo(
  ({
    level,
    levelStyle: style,
    cellSize,
    cornerRadius,
  }: {
    level: number;
    levelStyle: HeatmapLevelStyle;
    cellSize: number;
    cornerRadius: number;
  }) => {
    const swatchStyle: React.CSSProperties &
      Record<`--${string}`, string | number> = {
      "--chart-color": style.color,
      "--chart-opacity": style.patternOpacity ?? 1,
      "--chart-radius": `${cornerRadius}px`,
      "--chart-size": `${cellSize}px`,
    };

    if (isHeatmapLevelPattern(style) && style.pattern) {
      const patternId = heatmapLevelPatternId(level);

      const patternNode = renderPatternPreset(
        style.pattern,
        patternId,
        heatmapLevelPatternRenderOptions(style)
      );

      return (
        <span
          aria-hidden="true"
          className="block size-(--chart-size) shrink-0 overflow-hidden rounded-(--chart-radius) opacity-(--chart-opacity)"
          style={swatchStyle}
        >
          <svg
            aria-hidden="true"
            className="block size-full"
            viewBox={`0 0 ${cellSize} ${cellSize}`}
          >
            {patternNode ? <defs>{patternNode}</defs> : null}
            <rect
              fill={patternNode ? `url(#${patternId})` : style.color}
              height={cellSize}
              rx={cornerRadius}
              ry={cornerRadius}
              width={cellSize}
            />
          </svg>
        </span>
      );
    }

    return (
      <span
        aria-hidden="true"
        className={cn(
          "box-border block size-(--chart-size) shrink-0 rounded-(--chart-radius) bg-(--chart-color)",
          level === 0 && "border border-(--chart-color)"
        )}
        style={swatchStyle}
      />
    );
  }
);

HeatmapLegendSwatch.displayName = "HeatmapLegendSwatch";

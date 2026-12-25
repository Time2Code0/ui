"use client";

import type { SpringConfig } from "../chart-core/chart-config-context";

import { memo, useMemo } from "react";

import { resolveTooltipBoxMotion } from "../chart-core/chart-config-context";
import { TooltipBox } from "../chart-tooltip/tooltip-box";
import { TooltipHeader } from "../chart-tooltip/tooltip-content";
import {
  TOOLTIP_HIDE_DELAY_MS,
  useDelayedTooltipData,
} from "../chart-tooltip/use-delayed-tooltip-data";
import { useHeatmap, useHeatmapInteraction } from "./heatmap-context";
import {
  formatHeatmapContributionLabel,
  formatHeatmapTooltipDate,
  formatHeatmapTooltipWeekday,
} from "./heatmap-utils";

export interface HeatmapTooltipProps {
  /**
   * Tooltip panel background color (CSS variable or color value).
   * @default var(--color-background)
   */
  backgroundColor?: string;
  /** Custom class name */
  className?: string;
  /**
   * Spring damping for the panel following the hovered cell (same scale as
   * `ChartTooltip`). `0` disables the follow spring.
   * @default 20
   */
  damping?: number;
  /** Custom contribution line (bottom section). @default N contribution(s) */
  formatLabel?: (count: number, date: Date) => string;
  /**
   * Grace period before hiding when the pointer leaves a cell (ms).
   * Helps avoid flicker when moving quickly between adjacent cells.
   * @default 120
   */
  hideDelay?: number;
  /**
   * When true, the tooltip appears and disappears instantly with no motion.
   * @default false
   */
  instant?: boolean;
  /** Inline styles for the tooltip panel (background, blur, etc.). */
  panelStyle?: React.CSSProperties;
  /**
   * Delay before showing the tooltip on first hover (ms).
   * Moving between cells updates immediately once visible.
   * @default 0
   */
  showDelay?: number;
  /** Per-chart override for the panel follow spring (wins over `damping`). */
  springConfig?: SpringConfig;
}

export const HeatmapTooltip = memo(
  ({
    formatLabel = formatHeatmapContributionLabel,
    className = "",
    panelStyle,
    backgroundColor,
    showDelay = 0,
    hideDelay = TOOLTIP_HIDE_DELAY_MS,
    instant = false,
    damping,
    springConfig,
  }: HeatmapTooltipProps) => {
    const { containerRef, width, height } = useHeatmap();
    const { tooltipData } = useHeatmapInteraction();

    const displayData = useDelayedTooltipData(
      tooltipData,
      showDelay,
      hideDelay
    );

    const boxMotion = useMemo(() => {
      if (springConfig) {
        return { animate: true, springConfig };
      }

      if (damping === undefined) {
        return { animate: true, springConfig: undefined };
      }

      return resolveTooltipBoxMotion(damping);
    }, [damping, springConfig]);

    return (
      <TooltipBox
        animate={!instant && boxMotion.animate}
        backgroundColor={backgroundColor}
        className={className}
        containerHeight={height}
        containerRef={containerRef}
        containerWidth={width}
        entrance={!instant}
        exit={!instant}
        panelStyle={panelStyle}
        springConfig={boxMotion.springConfig}
        visible={displayData !== null}
        x={displayData?.x ?? 0}
        y={displayData?.y ?? 0}
      >
        {displayData && (
          <>
            <TooltipHeader>
              {formatHeatmapTooltipDate(displayData.date)}
              <div className="mt-0.5 text-xs font-normal text-foreground-muted">
                {formatHeatmapTooltipWeekday(displayData.date)}
              </div>
            </TooltipHeader>
            <div className="px-3.5 py-3 text-start text-sm text-foreground">
              {formatLabel(displayData.count, displayData.date)}
            </div>
          </>
        )}
      </TooltipBox>
    );
  }
);

HeatmapTooltip.displayName = "HeatmapTooltip";

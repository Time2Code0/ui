"use client";

import type { MotionValue, Transition } from "motion/react";
import type { ChartStatus } from "../chart-core/chart-phase";
import type { HeatmapBin } from "./heatmap-context";

import { memo, useCallback, useEffect, useMemo, useRef } from "react";

import { cn } from "cn";
import { animate, motion, useMotionValue } from "motion/react";

import { transitionWithDelay } from "../chart-utils/animation";
import {
  computeHeatmapEnterFadeDelayMs,
  HEATMAP_DEFAULT_ENTER_EASE,
  HEATMAP_INACTIVE_TRANSITION,
  HEATMAP_LOADING_BASE_CELL_OPACITY,
  HEATMAP_LOADING_CONCEAL_MS,
  heatmapLoadingCellParticipates,
  resolveHeatmapEnterFadeDurationSec,
} from "./heatmap-animation";
import { heatmapLevelCellFillOpacity } from "./heatmap-colors";
import { useHeatmap, useHeatmapInteraction } from "./heatmap-context";
import {
  getHeatmapContributionLevel,
  isHeatmapGhostBin,
  isHeatmapHoverEffectEnabled,
  resolveHeatmapDisplayRange,
  resolveHeatmapHoverStyle,
  resolveHeatmapRowOpacity,
} from "./heatmap-utils";

const HEATMAP_INACTIVE_OPACITY = 0.3;

const HEATMAP_CONCEAL_TRANSITION = {
  duration: HEATMAP_LOADING_CONCEAL_MS / 1000,
  ease: HEATMAP_DEFAULT_ENTER_EASE,
};

function computeHeatmapCellFaded(
  isCellHovering: boolean,
  isLevelHovering: boolean,
  hoveredCell: { column: number; row: number } | null,
  hoveredLegendLevel: number | null,
  cell: { column: number; row: number },
  count: number
) {
  if (isCellHovering && hoveredCell) {
    const isHighlighted =
      hoveredCell.column === cell.column && hoveredCell.row === cell.row;

    return { isDimmed: !isHighlighted, isHighlighted };
  }

  if (isLevelHovering && hoveredLegendLevel !== null) {
    const isHighlighted =
      getHeatmapContributionLevel(count) === hoveredLegendLevel;

    return { isDimmed: !isHighlighted, isHighlighted };
  }

  return { isDimmed: false, isHighlighted: false };
}

interface SyncCellLayerParams {
  animateCells: boolean;
  chartStatus: ChartStatus;
  dataOpacity: MotionValue<number>;
  isAwaitingLoadingConceal: boolean;
  isExitingToLoading: boolean;
  isLoadingResting: boolean;
  isReadyResting: boolean;
  isRevealActive: boolean;
  participates: boolean;
  pulseOpacity: MotionValue<number>;
  readyDataOpacity: number;
  shimmerOpacity: MotionValue<number>;
  showLoadingCellsLayer: boolean;
  showShimmerPulse: boolean;
  staggeredTransition: Transition;
}

function syncHeatmapCellLayerOpacities(params: SyncCellLayerParams) {
  const {
    animateCells,
    chartStatus,
    dataOpacity,
    isAwaitingLoadingConceal,
    isExitingToLoading,
    isLoadingResting,
    isReadyResting,
    isRevealActive,
    participates,
    pulseOpacity,
    readyDataOpacity,
    shimmerOpacity,
    showLoadingCellsLayer,
    showShimmerPulse,
    staggeredTransition,
  } = params;

  if (!animateCells) {
    if (isReadyResting) {
      dataOpacity.set(readyDataOpacity);
      shimmerOpacity.set(0);
      pulseOpacity.set(0);
    } else if (chartStatus === "loading") {
      dataOpacity.set(0);
      pulseOpacity.set(0);
      shimmerOpacity.set(
        participates && showLoadingCellsLayer
          ? 0
          : HEATMAP_LOADING_BASE_CELL_OPACITY
      );
    }

    return;
  }

  if (isLoadingResting) {
    animate(dataOpacity, 0, { duration: 0 });

    if (!showShimmerPulse) {
      animate(shimmerOpacity, HEATMAP_LOADING_BASE_CELL_OPACITY, {
        duration: 0,
      });
    }

    return;
  }

  if (isRevealActive) {
    pulseOpacity.set(0);
    shimmerOpacity.set(0);
    animate(dataOpacity, readyDataOpacity, staggeredTransition);

    return;
  }

  if (isAwaitingLoadingConceal || isExitingToLoading) {
    animate(dataOpacity, 0, HEATMAP_CONCEAL_TRANSITION);
    animate(shimmerOpacity, 0, { duration: 0 });

    return;
  }

  if (isReadyResting) {
    animate(dataOpacity, readyDataOpacity, HEATMAP_INACTIVE_TRANSITION);
    animate(shimmerOpacity, 0, { duration: 0 });
    pulseOpacity.set(0);
  }
}

export interface HeatmapCellsProps {
  /** Scale for the highlighted cell while hovering. @default 1 */
  activeScale?: number;
  /** Corner radius for each cell. @default 2 */
  cornerRadius?: number;
  /** Hide out-of-range bins (GitHub-style ghost cells). @default true */
  hideGhostCells?: boolean;
  /** Opacity for inactive cells while hovering. @default 0.3 */
  inactiveOpacity?: number;
  /** Scale for inactive cells while hovering. @default 1 */
  inactiveScale?: number;
  /** Pointer hover + dimming. @default true */
  interactive?: boolean;
  /** Per-row opacity multiplier (display row index). @default 1 */
  rowOpacity?: number | readonly number[];
}

interface HeatmapCellRectProps {
  activeScale: number;
  bin: HeatmapBin;
  cell: {
    column: number;
    row: number;
    x: number;
    y: number;
    width: number;
    height: number;
  };
  cornerRadius: number;
  inactiveOpacity: number;
  inactiveScale: number;
  interactive: boolean;
  isDimmed: boolean;
  isHighlighted: boolean;
  onEnter: (
    column: number,
    row: number,
    bin: HeatmapBin,
    x: number,
    y: number
  ) => void;
  onLeave: () => void;
  rowOpacity: number | readonly number[] | undefined;
}

const HeatmapMotionCell = memo(
  ({
    cell,
    bin,
    cornerRadius,
    fillScale,
    interactive,
    inactiveOpacity,
    inactiveScale,
    activeScale,
    rowOpacity,
    isDimmed,
    isHighlighted,
    onEnter,
    onLeave,
  }: HeatmapCellRectProps & {
    fillScale: (count: number | null | undefined) => string;
  }) => {
    const {
      chartStatus,
      chartPhase,
      isLoaded,
      revealMode,
      revealEpoch,
      animationDuration,
      enterTransition,
      enterStaggerScale,
      animateCells,
      showLoadingCells: showLoadingCellsLayer,
      loadingCellMaxOpacity,
      loadingCellRandomness,
      levelStyles,
    } = useHeatmap();

    const levelStyle =
      levelStyles[getHeatmapContributionLevel(bin.count ?? 0)] ??
      levelStyles[0];

    const targetFill = fillScale(bin.count);
    const emptyFill = fillScale(0);
    const patternFillOpacity = heatmapLevelCellFillOpacity(levelStyle);
    const dataOpacity = useMotionValue(0);
    const shimmerOpacity = useMotionValue(0);
    const pulseOpacity = useMotionValue(0);
    const wasShimmerPulsingRef = useRef(false);

    const isLoadingResting =
      chartStatus === "loading" && chartPhase === "loading";

    const isAwaitingLoadingConceal =
      chartStatus === "loading" && chartPhase === "ready";

    const isExitingToLoading = chartPhase === "exitingReady";

    const isRevealActive =
      chartPhase === "revealing" &&
      !isLoaded &&
      (revealMode === "fromLoading" || revealMode === "enter");

    const isReadyResting =
      chartStatus === "ready" && chartPhase === "ready" && isLoaded;

    const participates = useMemo(
      () =>
        heatmapLoadingCellParticipates(
          cell.column,
          cell.row,
          loadingCellRandomness
        ),
      [cell.column, cell.row, loadingCellRandomness]
    );

    const showShimmerPulse =
      animateCells && showLoadingCellsLayer && participates && isLoadingResting;

    const fadeDurationSec = resolveHeatmapEnterFadeDurationSec(
      enterTransition,
      animationDuration
    );

    const delayMs = computeHeatmapEnterFadeDelayMs({
      animationDurationMs: animationDuration,
      column: cell.column,
      enterStaggerScale,
      fadeDurationSec,
      revealEpoch,
      row: cell.row,
    });

    const staggeredTransition = transitionWithDelay(
      enterTransition,
      delayMs / 1000
    );

    const readyHoverStyle = resolveHeatmapHoverStyle(isHighlighted, isDimmed, {
      activeScale,
      inactiveOpacity,
      inactiveScale,
    });

    const rowOpacityMultiplier = resolveHeatmapRowOpacity(cell.row, rowOpacity);
    const readyDataOpacity = readyHoverStyle.opacity;
    const readyScale = isReadyResting ? readyHoverStyle.scale : 1;
    const transformOrigin = `${cell.x + cell.width / 2}px ${cell.y + cell.height / 2}px`;

    useEffect(() => {
      if (showShimmerPulse) {
        if (isLoadingResting && !wasShimmerPulsingRef.current) {
          pulseOpacity.set(0);
        }

        wasShimmerPulsingRef.current = true;
      } else {
        wasShimmerPulsingRef.current = false;
        pulseOpacity.set(0);
      }

      let cancelled = false;
      let current: ReturnType<typeof animate> | undefined;

      const pulse = (delay = 0) => {
        current = animate(pulseOpacity, Math.random() * loadingCellMaxOpacity, {
          delay,
          duration: 0.35 + Math.random() * 0.85,
          ease: [0.45, 0, 0.55, 1],
          onComplete: () => {
            if (!cancelled) {
              pulse(0.08 + Math.random() * 0.42);
            }
          },
        });
      };

      if (showShimmerPulse) {
        pulse();
      }

      return () => {
        cancelled = true;
        current?.stop();
      };
    }, [
      isLoadingResting,
      loadingCellMaxOpacity,
      pulseOpacity,
      showShimmerPulse,
    ]);

    useEffect(() => {
      syncHeatmapCellLayerOpacities({
        animateCells,
        chartStatus,
        dataOpacity,
        isAwaitingLoadingConceal,
        isExitingToLoading,
        isLoadingResting,
        isReadyResting,
        isRevealActive,
        participates,
        pulseOpacity,
        readyDataOpacity,
        shimmerOpacity,
        showLoadingCellsLayer,
        showShimmerPulse,
        staggeredTransition,
      });
    }, [
      animateCells,
      chartStatus,
      dataOpacity,
      isAwaitingLoadingConceal,
      isExitingToLoading,
      isLoadingResting,
      isReadyResting,
      isRevealActive,
      participates,
      pulseOpacity,
      readyDataOpacity,
      shimmerOpacity,
      showLoadingCellsLayer,
      showShimmerPulse,
      staggeredTransition,
    ]);

    const cellProps = {
      height: cell.height,
      rx: cornerRadius,
      ry: cornerRadius,
      width: cell.width,
      x: cell.x,
      y: cell.y,
    };

    return (
      <motion.g
        animate={{ scale: readyScale }}
        style={{ transformOrigin }}
        transition={HEATMAP_INACTIVE_TRANSITION}
      >
        <motion.rect
          {...cellProps}
          fill={targetFill}
          fillOpacity={patternFillOpacity * rowOpacityMultiplier}
          onPointerEnter={() => {
            onEnter(cell.column, cell.row, bin, cell.x, cell.y);
          }}
          onPointerLeave={onLeave}
          className={cn(interactive && "cursor-pointer")}
          style={{ opacity: dataOpacity }}
        />
        <motion.rect
          {...cellProps}
          fill={emptyFill}
          pointerEvents="none"
          style={{
            opacity: showShimmerPulse ? pulseOpacity : shimmerOpacity,
          }}
        />
      </motion.g>
    );
  }
);

HeatmapMotionCell.displayName = "HeatmapMotionCell";

export const HeatmapCells = memo(
  ({
    cornerRadius = 2,
    inactiveOpacity = HEATMAP_INACTIVE_OPACITY,
    inactiveScale = 1,
    activeScale = 1,
    rowOpacity,
    interactive = true,
    hideGhostCells = true,
  }: HeatmapCellsProps) => {
    const {
      data,
      binWidth,
      binHeight,
      gap,
      margin,
      xScale,
      yScale,
      chartStatus,
      fillScale,
    } = useHeatmap();

    const cellsInteractive = interactive && chartStatus !== "loading";

    const {
      hoveredCell,
      hoveredLegendLevel,
      setHoveredCell,
      setHoveredLegendLevel,
      setTooltipData,
    } = useHeatmapInteraction();

    const handleCellEnter = useCallback(
      (column: number, row: number, bin: HeatmapBin, x: number, y: number) => {
        if (!cellsInteractive) {
          return;
        }

        setHoveredLegendLevel(null);
        setHoveredCell({ column, row });
        setTooltipData({
          column,
          count: bin.count,
          date: bin.date,
          row,
          x: margin.left + x + binWidth / 2,
          y: margin.top + y + binHeight / 2,
        });
      },
      [
        binHeight,
        binWidth,
        cellsInteractive,
        margin.left,
        margin.top,
        setHoveredCell,
        setHoveredLegendLevel,
        setTooltipData,
      ]
    );

    const handleCellLeave = useCallback(() => {
      if (!cellsInteractive) {
        return;
      }

      setHoveredCell(null);
      setTooltipData(null);
    }, [cellsInteractive, setHoveredCell, setTooltipData]);

    const inactiveEnabled = isHeatmapHoverEffectEnabled({
      activeScale,
      inactiveOpacity,
      inactiveScale,
    });

    const isCellHovering =
      cellsInteractive && hoveredCell !== null && inactiveEnabled;

    const isLevelHovering =
      cellsInteractive && hoveredLegendLevel !== null && inactiveEnabled;

    const displayRange = useMemo(
      () => (hideGhostCells ? resolveHeatmapDisplayRange(data) : null),
      [data, hideGhostCells]
    );

    // WARNING: keep the `cell` objects stable, or `memo` on HeatmapMotionCell never skips and every hover re-renders every cell.
    const cells = useMemo(
      () =>
        data.flatMap((datum, column) =>
          datum.bins.flatMap((bin, row) =>
            displayRange && isHeatmapGhostBin(bin, displayRange)
              ? []
              : [
                  {
                    bin,
                    cell: {
                      column,
                      height: binHeight - gap,
                      row,
                      width: binWidth - gap,
                      x: xScale(column),
                      y: yScale(row) + gap,
                    },
                  },
                ]
          )
        ),
      [binHeight, binWidth, data, displayRange, gap, xScale, yScale]
    );

    return (
      <g>
        {cells.map(({ bin, cell }) => (
          <HeatmapMotionCell
            {...computeHeatmapCellFaded(
              isCellHovering,
              isLevelHovering,
              hoveredCell,
              hoveredLegendLevel,
              cell,
              bin.count
            )}
            activeScale={activeScale}
            bin={bin}
            cell={cell}
            cornerRadius={cornerRadius}
            fillScale={fillScale}
            inactiveOpacity={inactiveOpacity}
            inactiveScale={inactiveScale}
            interactive={cellsInteractive}
            key={`heatmap-cell-${cell.column}-${cell.row}`}
            onEnter={handleCellEnter}
            onLeave={handleCellLeave}
            rowOpacity={rowOpacity}
          />
        ))}
      </g>
    );
  }
);

HeatmapCells.displayName = "HeatmapCells";

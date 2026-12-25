"use client";

import type { RefObject } from "react";
import type { Margin } from "../chart-core/chart-context";
import type {
  PatternPresetId,
  PatternPresetOptions,
} from "../chart-patterns/pattern-preset";

import { useId } from "react";
import { createPortal } from "react-dom";

import {
  useChartPortalContainer,
  useChartStable,
} from "../chart-core/chart-context";
import { renderPatternPreset } from "../chart-patterns/pattern-preset";

const BRUSH_TRACK_OUTER_FADE = 0.15;

const PANE_CLASS_NAME =
  "pointer-events-none absolute top-(--chart-top) left-(--chart-left) h-(--chart-height) w-(--chart-width) mask-(--chart-mask) backdrop-blur-(--chart-blur)";

export interface ChartBrushTrackOverlayStyle {
  /** Backdrop blur in px (0–5). @default 1.5 */
  blurPx?: number;
  /** Fade blur at the outer left/right track ends. @default true */
  fadeOuterEdges?: boolean;
}

function outsidePaneMask(edge: "left" | "right", fadeOuterEdges: boolean) {
  if (!fadeOuterEdges) {
    return "none";
  }

  const direction = edge === "left" ? "to right" : "to left";

  return `linear-gradient(${direction}, transparent 0%, black ${BRUSH_TRACK_OUTER_FADE * 100}%, black 100%)`;
}

export interface ChartBrushTrackOverlayProps extends ChartBrushTrackOverlayStyle {
  innerHeight: number;
  innerWidth: number;
  /** Pixel x of the selection start within the plot area. */
  selectionX0: number;
  /** Pixel x of the selection end within the plot area. */
  selectionX1: number;
}

export interface ChartBrushOverlayHost {
  containerRef: RefObject<HTMLDivElement | null>;
  margin: Margin;
}

export function ChartBrushTrackOverlayContent({
  containerRef,
  margin,
  innerWidth,
  innerHeight,
  selectionX0,
  selectionX1,
  blurPx = 1.5,
  fadeOuterEdges = true,
}: ChartBrushTrackOverlayProps & ChartBrushOverlayHost) {
  const blur = `${Math.min(5, Math.max(0, blurPx))}px`;

  const container = useChartPortalContainer(containerRef);

  if (!container) {
    return null;
  }

  const x0 = Math.max(0, Math.min(selectionX0, selectionX1, innerWidth));

  const x1 = Math.max(
    x0,
    Math.min(Math.max(selectionX0, selectionX1), innerWidth)
  );

  const leftWidth = Math.max(0, x0);
  const rightWidth = Math.max(0, innerWidth - x1);

  if (leftWidth <= 0 && rightWidth <= 0) {
    return null;
  }

  const plotLeft = margin.left;
  const plotTop = margin.top;

  const leftStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-height": `${innerHeight}px`,
    "--chart-left": `${plotLeft}px`,
    "--chart-top": `${plotTop}px`,
    "--chart-width": `${leftWidth}px`,
    "--chart-blur": blur,
    "--chart-mask": outsidePaneMask("left", fadeOuterEdges),
  };

  const rightStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-height": `${innerHeight}px`,
    "--chart-left": `${plotLeft + x1}px`,
    "--chart-top": `${plotTop}px`,
    "--chart-width": `${rightWidth}px`,
    "--chart-blur": blur,
    "--chart-mask": outsidePaneMask("right", fadeOuterEdges),
  };

  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-1"
    >
      {leftWidth > 0 ? (
        <div className={PANE_CLASS_NAME} style={leftStyle} />
      ) : null}
      {rightWidth > 0 ? (
        <div className={PANE_CLASS_NAME} style={rightStyle} />
      ) : null}
    </div>,
    container
  );
}

export function ChartBrushTrackOverlay(props: ChartBrushTrackOverlayProps) {
  const { containerRef, margin } = useChartStable();

  return (
    <ChartBrushTrackOverlayContent
      {...props}
      containerRef={containerRef}
      margin={margin}
    />
  );
}

const HANDLE_HEIGHT_PX = 24;
const HANDLE_WIDTH_PX = 4;

export interface ChartBrushHandleOverlayProps {
  innerHeight: number;
  innerWidth: number;
  /** Pixel x of the selection start within the plot area. */
  selectionX0: number;
  /** Pixel x of the selection end within the plot area. */
  selectionX1: number;
}

function ChartBrushHandleOverlayContent({
  containerRef,
  margin,
  innerWidth,
  innerHeight,
  selectionX0,
  selectionX1,
}: ChartBrushHandleOverlayProps & ChartBrushOverlayHost) {
  const container = useChartPortalContainer(containerRef);

  if (!container) {
    return null;
  }

  const x0 = Math.max(0, Math.min(selectionX0, selectionX1, innerWidth));

  const x1 = Math.max(
    x0,
    Math.min(Math.max(selectionX0, selectionX1), innerWidth)
  );

  const edges = x0 === x1 ? [x0] : [x0, x1];

  const plotLeft = margin.left;
  const plotTop = margin.top;
  const handleTop = plotTop + (innerHeight - HANDLE_HEIGHT_PX) / 2;

  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-2"
    >
      {edges.map((edgeX) => {
        const handleStyle: React.CSSProperties &
          Record<`--${string}`, string | number> = {
          "--chart-height": `${HANDLE_HEIGHT_PX}px`,
          "--chart-left": `${plotLeft + edgeX - HANDLE_WIDTH_PX / 2}px`,
          "--chart-top": `${handleTop}px`,
          "--chart-width": `${HANDLE_WIDTH_PX}px`,
        };

        return (
          <div
            className="absolute top-(--chart-top) left-(--chart-left) h-(--chart-height) w-(--chart-width) shrink-0 rounded-lg bg-foreground/10"
            key={edgeX}
            style={handleStyle}
          />
        );
      })}
    </div>,
    container
  );
}

export function ChartBrushHandleOverlay(props: ChartBrushHandleOverlayProps) {
  const { containerRef, margin } = useChartStable();

  return (
    <ChartBrushHandleOverlayContent
      {...props}
      containerRef={containerRef}
      margin={margin}
    />
  );
}

export type ChartBrushPatternPreset = PatternPresetId;

export interface ChartBrushSelectionPattern extends PatternPresetOptions {
  color: string;
  opacity?: number;
  preset: ChartBrushPatternPreset;
}

export interface ChartBrushSelectionOverlayProps {
  innerHeight: number;
  innerWidth: number;
  pattern?: ChartBrushSelectionPattern;
  selectionX0: number;
  selectionX1: number;
}

function ChartBrushSelectionOverlayContent({
  containerRef,
  margin,
  innerWidth,
  innerHeight,
  selectionX0,
  selectionX1,
  pattern,
}: ChartBrushSelectionOverlayProps & ChartBrushOverlayHost) {
  const patternId = useId().replaceAll(":", "");

  const container = useChartPortalContainer(containerRef);

  if (!(container && pattern && pattern.preset !== "none")) {
    return null;
  }

  const x0 = Math.max(0, Math.min(selectionX0, selectionX1, innerWidth));

  const x1 = Math.max(
    x0,
    Math.min(Math.max(selectionX0, selectionX1), innerWidth)
  );

  const selectionWidth = x1 - x0;

  if (selectionWidth <= 0) {
    return null;
  }

  const plotLeft = margin.left;
  const plotTop = margin.top;

  const patternNode = renderPatternPreset(pattern.preset, patternId, {
    color: pattern.color,
    complement: pattern.complement,
    fill: pattern.fill,
    radius: pattern.radius,
    scale: pattern.scale,
    strokeWidth: pattern.strokeWidth,
    tileBackground: pattern.tileBackground,
  });

  if (!patternNode) {
    return null;
  }

  return createPortal(
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-1"
      height="100%"
      width="100%"
    >
      <defs>{patternNode}</defs>
      <rect
        fill={`url(#${patternId})`}
        fillOpacity={pattern.opacity ?? 1}
        height={innerHeight}
        width={selectionWidth}
        x={plotLeft + x0}
        y={plotTop}
      />
    </svg>,
    container
  );
}

export function ChartBrushSelectionOverlay(
  props: ChartBrushSelectionOverlayProps
) {
  const { containerRef, margin } = useChartStable();

  return (
    <ChartBrushSelectionOverlayContent
      {...props}
      containerRef={containerRef}
      margin={margin}
    />
  );
}

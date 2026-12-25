"use client";

import type { MotionValue } from "motion/react";
import type { RefObject } from "react";
import type { TooltipData } from "../chart-core/chart-context";
import type { ChartSelection } from "../chart-core/use-chart-interaction";
import type { ChartDatum } from "../chart-utils/chart-data";

import { useId, useLayoutEffect, useMemo, useRef } from "react";

import { motion, useSpring } from "motion/react";

import { useChartConfig } from "../chart-core/chart-config-context";
import { useChartHover, useChartStable } from "../chart-core/chart-context";

interface SeriesHighlightLayerProps {
  /** Caller already gated `showHighlight && showLine`; this just routes through. */
  enabled: boolean;
  height: number;
  pathRef: RefObject<SVGPathElement | null>;
  stroke: string;
  strokeWidth: number;
}

function HighlightSegment({
  pathRef,
  visible,
  stroke,
  strokeWidth,
  height,
  x,
  width,
}: HighlightSegmentProps) {
  const clipId = useId();
  const highlightRef = useRef<SVGPathElement>(null);

  useLayoutEffect(() => {
    if (!visible) {
      return;
    }

    highlightRef.current?.setAttribute(
      "d",
      pathRef.current?.getAttribute("d") ?? ""
    );
  });

  if (!visible) {
    return null;
  }

  return (
    <>
      <defs>
        <clipPath id={clipId}>
          <motion.rect
            height={height + strokeWidth * 2}
            width={width}
            x={x}
            y={-strokeWidth}
          />
        </clipPath>
      </defs>
      <motion.path
        animate={{ opacity: 1 }}
        clipPath={`url(#${clipId})`}
        exit={{ opacity: 0 }}
        fill="none"
        initial={{ opacity: 0 }}
        ref={highlightRef}
        stroke={stroke}
        strokeLinecap="round"
        strokeWidth={strokeWidth}
        transition={{ duration: 0.4, ease: "easeInOut" }}
      />
    </>
  );
}

const INACTIVE_SEGMENT: SegmentBounds = {
  isActive: false,
  width: 0,
  x: 0,
};

function computeSegmentBounds(
  data: ChartDatum[],
  xScale: (value: Date) => number | undefined,
  xAccessor: (d: ChartDatum) => Date,
  tooltipData: Pick<TooltipData, "index"> | null | undefined,
  selection:
    | Pick<ChartSelection, "active" | "startX" | "endX">
    | null
    | undefined
) {
  if (data.length === 0) {
    return INACTIVE_SEGMENT;
  }

  if (selection?.active === true) {
    const x = Math.min(selection.startX, selection.endX);
    const width = Math.abs(selection.endX - selection.startX);

    return { isActive: true, width, x };
  }

  if (!tooltipData) {
    return INACTIVE_SEGMENT;
  }

  const idx = tooltipData.index;
  const startIdx = Math.max(0, idx - 1);
  const endIdx = Math.min(data.length - 1, idx + 1);
  const startPoint = data[startIdx];
  const endPoint = data[endIdx];

  if (!(startPoint && endPoint)) {
    return INACTIVE_SEGMENT;
  }

  const startX = xScale(xAccessor(startPoint)) ?? 0;
  const endX = xScale(xAccessor(endPoint)) ?? 0;

  return { isActive: true, width: Math.max(0, endX - startX), x: startX };
}

function useHighlightSegment({
  enabled = true,
}: {
  enabled?: boolean;
} = {}) {
  const { data, xScale, xAccessor } = useChartStable();
  const { tooltipData, selection } = useChartHover();
  const { highlightSpring } = useChartConfig();

  const bounds = useMemo(
    () =>
      enabled
        ? computeSegmentBounds(data, xScale, xAccessor, tooltipData, selection)
        : INACTIVE_SEGMENT,
    [enabled, data, xScale, xAccessor, tooltipData, selection]
  );

  const xSpring = useSpring(0, highlightSpring);
  const widthSpring = useSpring(0, highlightSpring);

  // WARNING: must stay a layout effect, or the band slides in from 0 instead of appearing at the hovered point.
  const wasActive = useRef(false);
  useLayoutEffect(() => {
    if (bounds.isActive && !wasActive.current) {
      xSpring.jump(bounds.x);
      widthSpring.jump(bounds.width);
    } else {
      xSpring.set(bounds.x);
      widthSpring.set(bounds.width);
    }

    wasActive.current = bounds.isActive;
  }, [bounds, xSpring, widthSpring]);

  return { isActive: bounds.isActive, widthSpring, xSpring };
}

/**
 * Self-contained hover-highlight band over a series stroke.
 *
 * Owns the `useHighlightSegment` subscription (which reads both stable + hover
 * context) so the parent <Area> / <Line> can stay on the stable slice. This
 * component still re-renders on hover — that's the price of driving the
 * highlight band — but it's a tiny leaf so the cost is bounded to itself.
 */
export function SeriesHighlightLayer({
  enabled,
  height,
  pathRef,
  stroke,
  strokeWidth,
}: SeriesHighlightLayerProps) {
  const { isLoaded } = useChartStable();
  const { xSpring, widthSpring, isActive } = useHighlightSegment({ enabled });

  return (
    <HighlightSegment
      height={height}
      pathRef={pathRef}
      stroke={stroke}
      strokeWidth={strokeWidth}
      visible={enabled && isActive && isLoaded}
      width={widthSpring}
      x={xSpring}
    />
  );
}

SeriesHighlightLayer.displayName = "SeriesHighlightLayer";

interface HighlightSegmentProps {
  height: number;
  pathRef: RefObject<SVGPathElement | null>;
  stroke: string;
  strokeWidth: number;
  visible: boolean;
  width: MotionValue<number>;
  x: MotionValue<number>;
}

HighlightSegment.displayName = "HighlightSegment";

interface SegmentBounds {
  isActive: boolean;
  width: number;
  x: number;
}

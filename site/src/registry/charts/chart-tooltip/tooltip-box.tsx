"use client";

import type { MotionValue } from "motion/react";
import type { RefObject } from "react";
import type { SpringConfig } from "../chart-core/chart-config-context";

import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { cn } from "cn";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useSpring,
} from "motion/react";

import { useChartConfig } from "../chart-core/chart-config-context";
import {
  chartCssVars,
  useChartPortalContainer,
} from "../chart-core/chart-context";

export interface TooltipBoxProps {
  /** Animate panel position with a spring. @default true */
  animate?: boolean;
  /**
   * Tooltip panel background color (CSS variable or color value).
   * @default var(--color-background)
   */
  backgroundColor?: string;
  /** Tooltip content */
  children: React.ReactNode;
  /** Custom class name */
  className?: string;
  /** Container height for bounds clamping */
  containerHeight: number;
  /** Container ref for portal rendering */
  containerRef: RefObject<HTMLDivElement | null>;
  /** Container width for flip detection */
  containerWidth: number;
  /** Fade/scale the panel on show. @default true */
  entrance?: boolean;
  /**
   * Fade the panel out when `visible` turns false (via `AnimatePresence`).
   * Requires `entrance`. Keep the box mounted and toggle `visible` (rather
   * than unmounting it) so the exit can play.
   * @default true
   */
  exit?: boolean;
  /** Force flip direction (for custom positioning) */
  flipped?: boolean;
  /**
   * X (container px) that decides which side the panel opens on. Defaults to `x`.
   * Nearest-point hover passes the column x so every point in a column opens
   * on the same side (no flip — and entrance replay — between nearby points).
   */
  flipX?: number;
  /** Override left position (bypasses internal calculation) */
  left?: number | ReturnType<typeof useSpring>;
  /** Offset from the target position */
  offset?: number;
  /** Inline styles for the inner tooltip panel. */
  panelStyle?: React.CSSProperties;
  /**
   * Replay the panel entrance when it flips sides. `false` springs the panel
   * across instead (used by nearest-point hover, where neighbouring points
   * can sit on either side of the flip line).
   * @default true
   */
  replayOnFlip?: boolean;
  /** Per-chart override; falls back to `ChartConfigProvider.tooltipBoxSpring`. */
  springConfig?: SpringConfig;
  /** Override top position (bypasses internal calculation) */
  top?: number | ReturnType<typeof useSpring>;
  /** Whether the tooltip is visible */
  visible: boolean;
  /** X position in pixels (relative to container) */
  x: number;
  /** Y position in pixels (relative to container) */
  y: number;
}

const TOOLTIP_PANEL_CLASS_NAME =
  // oxlint-disable-next-line outtrue/no-raw-values, shadcn/no-arbitrary-values -- a 1px highlight inside the border, so the radius follows it
  "relative min-w-40 rounded-xl border not-dark:bg-clip-padding text-foreground shadow-lg/5 before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-xl)-1px)] before:shadow-[0_1px_rgb(0_0_0/0.04)] dark:before:shadow-[0_-1px_rgb(255_255_255/0.06)]";

const TOOLTIP_PANEL_INNER_CLASS_NAME =
  // oxlint-disable-next-line shadcn/no-arbitrary-values -- a 1px highlight inside the border, so the radius follows it
  "overflow-hidden rounded-[calc(var(--radius-xl)-1px)]";

function moveTo(spring: MotionValue<number>, value: number, snap: boolean) {
  if (snap) {
    spring.jump(value);
  } else {
    spring.set(value);
  }
}

const DEFAULT_TOOLTIP_WIDTH = 180;

const DEFAULT_TOOLTIP_HEIGHT = 80;

function resolveTooltipTarget({
  x,
  flipX = x,
  y,
  width,
  height,
  offset,
  containerWidth,
  containerHeight,
}: {
  x: number;
  flipX?: number;
  y: number;
  width: number;
  height: number;
  offset: number;
  containerWidth: number;
  containerHeight: number;
}) {
  const flipped = flipX + width + offset > containerWidth;

  return {
    flipped,
    left: flipped ? x - offset - width : x + offset,
    top: Math.max(
      offset,
      Math.min(y - height / 2, containerHeight - height - offset)
    ),
  };
}

function TooltipBoxInner({
  x,
  y,
  containerWidth,
  containerHeight,
  offset = 16,
  className = "",
  children,
  left: leftOverride,
  top: topOverride,
  flipped: flippedOverride,
  flipX,
  springConfig,
  animate = true,
  entrance = true,
  exit: _exit,
  replayOnFlip = true,
  panelStyle,
  backgroundColor = chartCssVars.tooltipBackground,
  container,
}: Omit<TooltipBoxProps, "visible" | "containerRef"> & {
  container: HTMLElement;
}) {
  const { tooltipBoxSpring } = useChartConfig();
  const reducedMotion = useReducedMotion() === true;
  const effectiveSpring = springConfig ?? tooltipBoxSpring;

  const tooltipRef = useRef<HTMLDivElement>(null);
  const tooltipWidthRef = useRef(DEFAULT_TOOLTIP_WIDTH);
  const tooltipHeightRef = useRef(DEFAULT_TOOLTIP_HEIGHT);
  const [staticPosition, setStaticPosition] = useState({ left: x, top: y });
  const hasPositionedRef = useRef(false);

  const [flip, setFlip] = useState(() => ({
    flipped: (flipX ?? x) + DEFAULT_TOOLTIP_WIDTH + offset > containerWidth,
    key: 0,
  }));

  const shouldFlipX = flip.flipped;

  const initialTarget = resolveTooltipTarget({
    containerHeight,
    containerWidth,
    flipX,
    height: DEFAULT_TOOLTIP_HEIGHT,
    offset,
    width: DEFAULT_TOOLTIP_WIDTH,
    x,
    y,
  });

  const animatedLeft = useSpring(initialTarget.left, effectiveSpring);
  const animatedTop = useSpring(initialTarget.top, effectiveSpring);

  useLayoutEffect(() => {
    if (!tooltipRef.current) {
      return;
    }

    const el = tooltipRef.current;
    const w = el.offsetWidth;
    const h = el.offsetHeight;

    if (w > 0) {
      tooltipWidthRef.current = w;
    }

    if (h > 0) {
      tooltipHeightRef.current = h;
    }

    const target = resolveTooltipTarget({
      containerHeight,
      containerWidth,
      flipX,
      height: tooltipHeightRef.current,
      offset,
      width: tooltipWidthRef.current,
      x,
      y,
    });

    setFlip((prev) =>
      prev.flipped === target.flipped
        ? prev
        : { flipped: target.flipped, key: prev.key + 1 }
    );
    const tx = target.left;
    const ty = target.top;

    if (!animate) {
      setStaticPosition({ left: tx, top: ty });

      return;
    }

    const snap = reducedMotion || !hasPositionedRef.current;
    hasPositionedRef.current = true;

    if (leftOverride === undefined) {
      moveTo(animatedLeft, tx, snap);
    }

    if (topOverride === undefined) {
      moveTo(animatedTop, ty, snap);
    }
  }, [
    x,
    flipX,
    y,
    containerWidth,
    containerHeight,
    offset,
    leftOverride,
    topOverride,
    animate,
    animatedLeft,
    animatedTop,
    reducedMotion,
  ]);

  const flipKey = replayOnFlip ? flip.key : 0;

  const finalLeft = animate
    ? (leftOverride ?? animatedLeft)
    : staticPosition.left;

  const finalTop = animate ? (topOverride ?? animatedTop) : staticPosition.top;
  const isFlipped = flippedOverride ?? shouldFlipX;

  const panelClassName = cn(
    TOOLTIP_PANEL_CLASS_NAME,
    "bg-(--chart-panel-background)",
    isFlipped ? "origin-top-right" : "origin-top-left",
    panelStyle?.backdropFilter === undefined && "backdrop-blur-md"
  );

  const panelStyleResolved: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-panel-background": backgroundColor,
    ...panelStyle,
  };

  if (!entrance) {
    const positionStyle: React.CSSProperties &
      Record<`--${string}`, string | number> = {
      "--chart-left": `${staticPosition.left}px`,
      "--chart-top": `${staticPosition.top}px`,
    };

    return createPortal(
      <div
        className={cn(
          "pointer-events-none absolute top-(--chart-top) left-(--chart-left) z-50",
          className
        )}
        ref={tooltipRef}
        style={positionStyle}
      >
        <div className={panelClassName} style={panelStyleResolved}>
          <div className={TOOLTIP_PANEL_INNER_CLASS_NAME}>{children}</div>
        </div>
      </div>,
      container
    );
  }

  return createPortal(
    <motion.div
      animate={{ opacity: 1 }}
      className={cn("pointer-events-none absolute z-50", className)}
      exit={{ opacity: 0 }}
      initial={{ opacity: 0 }}
      ref={tooltipRef}
      style={{ left: finalLeft, top: finalTop }}
      transition={{ duration: 0.1 }}
    >
      <motion.div
        animate={{ opacity: 1, scale: 1, x: 0 }}
        className={panelClassName}
        initial={
          reducedMotion
            ? { opacity: 0 }
            : { opacity: 0, scale: 0.85, x: isFlipped ? 20 : -20 }
        }
        key={flipKey}
        style={panelStyleResolved}
        transition={{ damping: 25, stiffness: 300, type: "spring" }}
      >
        <div className={TOOLTIP_PANEL_INNER_CLASS_NAME}>{children}</div>
      </motion.div>
    </motion.div>,
    container
  );
}

// WARNING: mount the inner component only while visible, or its springs start at 0 instead of the cursor.
export function TooltipBox(props: TooltipBoxProps) {
  const container = useChartPortalContainer(props.containerRef);

  if (!container) {
    return null;
  }

  const inner = props.visible ? (
    <TooltipBoxInner {...props} container={container} key="tooltip-box" />
  ) : null;

  if (props.exit !== false && props.entrance !== false) {
    return <AnimatePresence>{inner}</AnimatePresence>;
  }

  return inner;
}

TooltipBox.displayName = "TooltipBox";

"use client";

import type { Transition } from "motion/react";
import type { CSSProperties, ReactNode } from "react";

import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "cn";
import { motion, useTransform } from "motion/react";

import { intFmt } from "../chart-utils/formatters";
import { isNumber, isObject } from "../chart-utils/type-guards";
import { useEnterComplete } from "../chart-utils/use-enter-complete";
import { useMountProgress } from "../chart-utils/use-mount-progress";

export interface FunnelGradientStop {
  color: string;
  offset: string | number;
}

export interface FunnelStage {
  /** Override the chart-level color for this segment */
  color?: string;
  /** Custom display string (overrides formatted value) */
  displayValue?: string;
  /**
   * Apply a linear gradient to this segment.
   * Provide an array of color stops, e.g. `[{ offset: "0%", color: "#8B5CF6" }, { offset: "100%", color: "#3B82F6" }]`.
   * When set, this takes priority over the segment and chart-level `color` for the innermost ring.
   * Outer halo rings use the first stop color as their solid color.
   */
  gradient?: FunnelGradientStop[];
  /** Stage name displayed below the segment */
  label: string;
  /** Numeric value (first item is treated as 100%) */
  value: number;
}

export interface FunnelChartProps {
  /** Additional CSS class */
  className?: string;
  /** Default color for all segments @default var(--color-chart-1) */
  color?: string;
  /** Array of funnel stages */
  data: FunnelStage[];
  /** Edge style for the funnel segments. @default "curved" */
  edges?: "curved" | "straight";
  /** Framer Motion transition for segment enter animation */
  enterTransition?: Transition;
  /** Custom percentage formatter. Rounds to an integer by default. */
  formatPercentage?: (pct: number) => string;
  /** Custom value formatter. Uses locale formatting by default. */
  formatValue?: (value: number) => string;
  /** Gap between segments in pixels. @default 4 */
  gap?: number;
  /**
   * Grid configuration. Pass `true` for default bands + lines, or an object for fine control.
   * @default false
   */
  grid?:
    | boolean
    | {
        /** Show alternating background bands behind each segment. @default true */
        bands?: boolean;
        /** Color of the background bands. @default var(--color-muted) */
        bandColor?: string;
        /** Show grid lines at each gap between segments. @default true */
        lines?: boolean;
        /** Color of the grid lines. @default color-mix(in oklab, var(--color-foreground) 10%, transparent) */
        lineColor?: string;
        /** Opacity of the grid lines. @default 1 */
        lineOpacity?: number;
        /** Width of the grid lines in pixels. @default 1 */
        lineWidth?: number;
      };
  /** Controlled hover state — index of the hovered segment */
  hoveredIndex?: number | null;
  /**
   * Where the label group sits within the segment cell.
   * For horizontal funnel: start=top, end=bottom.
   * For vertical funnel: start=left, end=right.
   * @default "center"
   */
  labelAlign?: "center" | "start" | "end";
  /**
   * Controls how segment labels (value, percentage, stage name) are arranged.
   * - "spread": Value/percentage/label are spread apart (top/center/bottom for horizontal,
   *   left/center/right for vertical).
   * - "grouped": All label items stack together in a tight group.
   *
   * When "grouped", use `labelOrientation` and `labelAlign` for full control.
   * @default "spread"
   */
  labelLayout?: "spread" | "grouped";
  /**
   * Stack direction of the label group. Only applies when `labelLayout="grouped"`.
   * - "vertical": Items stack top-to-bottom. Default for horizontal funnels.
   * - "horizontal": Items stack left-to-right. Default for vertical funnels.
   */
  labelOrientation?: "vertical" | "horizontal";
  /** Number of concentric halo rings per segment @default 3 */
  layers?: number;
  /** Callback when hover state changes */
  onHoverChange?: (index: number | null) => void;
  /** Layout direction @default "horizontal" */
  orientation?: "horizontal" | "vertical";
  /**
   * Render a pattern definition. Receives a unique `id` string per segment
   * and the resolved `color`. Return a `<PatternLines>` (or any chart pattern)
   * inside an SVG `<defs>`. The component will use `fill="url(#id)"` on the
   * innermost ring while keeping outer halo rings as solid color.
   */
  renderPattern?: (id: string, color: string) => ReactNode;
  /** Show stage name labels @default true */
  showLabels?: boolean;
  /** Show percentage badges @default true */
  showPercentage?: boolean;
  /** Show value labels @default true */
  showValues?: boolean;
  /** Stagger delay between segments in seconds. @default 0.12 */
  staggerDelay?: number;
  /** Additional inline styles */
  style?: CSSProperties;
}

const fmtPct = (p: number) => `${Math.round(p)}%`;
const fmtVal = intFmt;

function hSegmentPath(
  normStart: number,
  normEnd: number,
  segW: number,
  H: number,
  layerScale: number,
  straight = false
) {
  const my = H / 2;
  const h0 = normStart * H * 0.44 * layerScale;
  const h1 = normEnd * H * 0.44 * layerScale;

  if (straight) {
    return `M 0 ${my - h0} L ${segW} ${my - h1} L ${segW} ${my + h1} L 0 ${my + h0} Z`;
  }

  const cx = segW * 0.55;
  const top = `M 0 ${my - h0} C ${cx} ${my - h0}, ${segW - cx} ${my - h1}, ${segW} ${my - h1}`;
  const bot = `L ${segW} ${my + h1} C ${segW - cx} ${my + h1}, ${cx} ${my + h0}, 0 ${my + h0}`;

  return `${top} ${bot} Z`;
}

function vSegmentPath(
  normStart: number,
  normEnd: number,
  segH: number,
  W: number,
  layerScale: number,
  straight = false
) {
  const mx = W / 2;
  const w0 = normStart * W * 0.44 * layerScale;
  const w1 = normEnd * W * 0.44 * layerScale;

  if (straight) {
    return `M ${mx - w0} 0 L ${mx - w1} ${segH} L ${mx + w1} ${segH} L ${mx + w0} 0 Z`;
  }

  const cy = segH * 0.55;
  const left = `M ${mx - w0} 0 C ${mx - w0} ${cy}, ${mx - w1} ${segH - cy}, ${mx - w1} ${segH}`;
  const right = `L ${mx + w1} ${segH} C ${mx + w1} ${segH - cy}, ${mx + w0} ${cy}, ${mx + w0} 0`;

  return `${left} ${right} Z`;
}

function FunnelRing({
  d,
  color,
  fill,
  opacity,
  hovered,
  horizontal,
  ringIndex,
  totalRings,
}: {
  d: string;
  color: string;
  fill?: string;
  opacity: number;
  hovered: boolean;
  horizontal: boolean;
  ringIndex: number;
  totalRings: number;
}) {
  const extraScale = 1 + (ringIndex / Math.max(totalRings - 1, 1)) * 0.12;
  const scale = hovered ? extraScale : 1;

  return (
    <motion.path
      animate={horizontal ? { scaleY: scale } : { scaleX: scale }}
      d={d}
      fill={fill ?? color}
      opacity={opacity}
      style={{ transformOrigin: "center center" }}
      transition={{
        damping: 24 - ringIndex * 3,
        stiffness: 300 - ringIndex * 60,
        type: "spring",
      }}
    />
  );
}

function FunnelSegment({
  index,
  normStart,
  normEnd,
  length,
  cross,
  horizontal,
  color,
  layers,
  staggerDelay,
  enterTransition,
  hovered,
  dimmed,
  renderPattern,
  straight,
  gradientStops,
}: {
  index: number;
  normStart: number;
  normEnd: number;
  length: number;
  cross: number;
  horizontal: boolean;
  color: string;
  layers: number;
  staggerDelay: number;
  enterTransition?: Transition;
  hovered: boolean;
  dimmed: boolean;
  renderPattern?: (id: string, color: string) => ReactNode;
  straight: boolean;
  gradientStops?: FunnelGradientStop[];
}) {
  const axis = horizontal ? "h" : "v";
  const patternId = `funnel-${axis}-pattern-${index}`;
  const gradientId = `funnel-${axis}-grad-${index}`;

  const mountProgress = useMountProgress(
    enterTransition,
    index * staggerDelay,
    index
  );

  const enterComplete = useEnterComplete(mountProgress);
  const entranceScaleX = useTransform(mountProgress, [0, 1], [0, 1]);
  const entranceScaleY = useTransform(mountProgress, [0, 1], [0, 1]);

  const width = horizontal ? length : cross;
  const height = horizontal ? cross : length;
  const segmentPath = horizontal ? hSegmentPath : vSegmentPath;

  const rings = Array.from({ length: layers }, (_, l) => {
    const scale = 1 - (l / layers) * 0.35;
    const opacity = 0.18 + (l / (layers - 1 || 1)) * 0.65;

    return {
      d: segmentPath(normStart, normEnd, length, cross, scale, straight),
      opacity,
    };
  });

  const svg = (
    <svg
      aria-hidden="true"
      className="absolute inset-0 size-full overflow-visible"
      preserveAspectRatio="none"
      role="presentation"
      viewBox={`0 0 ${width} ${height}`}
    >
      <defs>
        {gradientStops && (
          <linearGradient
            id={gradientId}
            x1="0"
            x2={horizontal ? "1" : "0"}
            y1="0"
            y2={horizontal ? "0" : "1"}
          >
            {gradientStops.map((stop) => (
              <stop
                key={`${stop.offset}-${stop.color}`}
                offset={
                  isNumber(stop.offset) ? `${stop.offset * 100}%` : stop.offset
                }
                stopColor={stop.color}
              />
            ))}
          </linearGradient>
        )}
        {renderPattern?.(patternId, color)}
      </defs>
      {rings.map((r, i) => {
        const isInnermost = i === rings.length - 1;
        let ringFill: string | undefined;

        if (isInnermost && renderPattern) {
          ringFill = `url(#${patternId})`;
        } else if (isInnermost && gradientStops) {
          ringFill = `url(#${gradientId})`;
        }

        return (
          <FunnelRing
            color={color}
            d={r.d}
            fill={ringFill}
            horizontal={horizontal}
            hovered={hovered}
            key={`${axis}-ring-${r.opacity.toFixed(2)}`}
            opacity={r.opacity}
            ringIndex={i}
            totalRings={layers}
          />
        );
      })}
    </svg>
  );

  return (
    <motion.div
      animate={{ opacity: dimmed ? 0.4 : 1 }}
      className={cn(
        "pointer-events-none relative shrink-0 overflow-visible",
        hovered ? "z-10" : "z-1"
      )}
      style={{ height, width }}
      transition={{ opacity: { duration: 0.15 } }}
    >
      {enterComplete ? (
        <div className="absolute inset-0 overflow-visible">{svg}</div>
      ) : (
        <motion.div
          className="absolute inset-0 overflow-visible"
          style={{
            scaleX: entranceScaleX,
            scaleY: entranceScaleY,
            transformOrigin: horizontal ? "left center" : "center top",
          }}
        >
          {svg}
        </motion.div>
      )}
    </motion.div>
  );
}

function SegmentLabel({
  stage,
  pct,
  isHorizontal,
  showValues = true,
  showPercentage = true,
  showLabels = true,
  formatPercentage = fmtPct,
  formatValue = fmtVal,
  index,
  staggerDelay,
  layout,
  orientation,
  align = "center",
}: {
  stage: FunnelStage;
  pct: number;
  isHorizontal: boolean;
  showValues?: boolean;
  showPercentage?: boolean;
  showLabels?: boolean;
  formatPercentage?: (p: number) => string;
  formatValue?: (v: number) => string;
  index: number;
  staggerDelay: number;
  layout?: "spread" | "grouped";
  orientation?: "vertical" | "horizontal";
  align?: "center" | "start" | "end";
}) {
  const display = stage.displayValue ?? formatValue(stage.value);

  const valueEl = showValues && (
    <span className="text-sm font-semibold whitespace-nowrap text-foreground">
      {display}
    </span>
  );

  const pctEl = showPercentage && (
    <span className="rounded-full bg-foreground px-3 py-1 text-xs font-bold text-background shadow-sm">
      {formatPercentage(pct)}
    </span>
  );

  const labelEl = showLabels && (
    <span className="text-xs font-medium whitespace-nowrap text-foreground-muted">
      {stage.label}
    </span>
  );

  if (layout !== "grouped") {
    return (
      <motion.div
        animate={{ opacity: 1 }}
        className={cn(
          "absolute inset-0 flex",
          isHorizontal ? "flex-col items-center" : "flex-row items-center"
        )}
        initial={{ opacity: 0 }}
        transition={{
          delay: index * staggerDelay + 0.25,
          duration: 0.35,
          ease: "easeOut",
        }}
      >
        {isHorizontal ? (
          <>
            <div className="flex h-[16%] items-end justify-center pb-1">
              {valueEl}
            </div>
            <div className="flex flex-1 items-center justify-center">
              {pctEl}
            </div>
            <div className="flex h-[16%] items-start justify-center pt-1">
              {labelEl}
            </div>
          </>
        ) : (
          <>
            <div className="flex w-[16%] items-center justify-end pe-2">
              {valueEl}
            </div>
            <div className="flex flex-1 items-center justify-center">
              {pctEl}
            </div>
            <div className="flex w-[16%] items-center justify-start ps-2">
              {labelEl}
            </div>
          </>
        )}
      </motion.div>
    );
  }

  const resolvedOrientation =
    orientation ?? (isHorizontal ? "vertical" : "horizontal");

  const isVerticalStack = resolvedOrientation === "vertical";

  const justifyMap = {
    center: "justify-center",
    end: "justify-end",
    start: "justify-start",
  } as const;

  const itemsMap = {
    center: "items-center",
    end: "items-end",
    start: "items-start",
  } as const;

  const paddingStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-padding": isHorizontal ? "8% 0" : "0 8%",
  };

  return (
    <motion.div
      animate={{ opacity: 1 }}
      className={cn(
        "absolute inset-0 flex items-center p-(--chart-padding)",
        isHorizontal ? "flex-col" : "flex-row",
        justifyMap[align]
      )}
      initial={{ opacity: 0 }}
      style={paddingStyle}
      transition={{
        delay: index * staggerDelay + 0.25,
        duration: 0.35,
        ease: "easeOut",
      }}
    >
      <div
        className={cn(
          "flex gap-1.5",
          isVerticalStack
            ? cn("flex-col", itemsMap[isHorizontal ? "center" : align])
            : cn("flex-row", itemsMap.center)
        )}
      >
        {valueEl}
        {pctEl}
        {labelEl}
      </div>
    </motion.div>
  );
}

function useElementBox() {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ h: 0, w: 0 });

  useEffect(() => {
    const { current: element } = ref;

    const measure = () => {
      if (!element) {
        return;
      }

      const { height: h, width: w } = element.getBoundingClientRect();

      if (w > 0 && h > 0) {
        setBox({ h, w });
      }
    };

    measure();
    const observer = new ResizeObserver(measure);

    if (element) {
      observer.observe(element);
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  return [ref, box] as const;
}

function useHoveredStage(
  controlledIndex: FunnelChartProps["hoveredIndex"],
  onHoverChange: FunnelChartProps["onHoverChange"]
) {
  const [internalIndex, setInternalIndex] = useState<number | null>(null);
  const isControlled = controlledIndex !== undefined;

  const setHoveredIndex = useCallback(
    (index: number | null) => {
      if (isControlled) {
        onHoverChange?.(index);
      } else {
        setInternalIndex(index);
      }
    },
    [isControlled, onHoverChange]
  );

  return [
    isControlled ? controlledIndex : internalIndex,
    setHoveredIndex,
  ] as const;
}

type FunnelGridConfig = Exclude<FunnelChartProps["grid"], boolean | undefined>;

interface FunnelGridProps extends FunnelGridConfig {
  chartHeight: number;
  chartWidth: number;
  gap: number;
  isHorizontal: boolean;
  segmentLength: number;
  stages: FunnelChartProps["data"];
}

function FunnelGridBands({
  bandColor = "var(--color-muted)",
  bands = true,
  chartHeight,
  chartWidth,
  gap,
  isHorizontal,
  segmentLength,
  stages,
}: FunnelGridProps) {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
      preserveAspectRatio="none"
      role="presentation"
      viewBox={`0 0 ${chartWidth} ${chartHeight}`}
    >
      {bands
        ? stages.map((stage, index) => {
            const start = (segmentLength + gap) * index;

            return index % 2 === 0 ? (
              <rect
                fill={bandColor}
                height={isHorizontal ? chartHeight : segmentLength}
                key={stage.label}
                width={isHorizontal ? segmentLength : chartWidth}
                x={isHorizontal ? start : 0}
                y={isHorizontal ? 0 : start}
              />
            ) : null;
          })
        : null}
    </svg>
  );
}

function FunnelGridLines({
  chartHeight,
  chartWidth,
  gap,
  isHorizontal,
  lineColor = "color-mix(in oklab, var(--color-foreground) 10%, transparent)",
  lineOpacity = 1,
  lines = true,
  lineWidth = 1,
  segmentLength,
  stages,
}: FunnelGridProps) {
  if (!lines) {
    return null;
  }

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
      preserveAspectRatio="none"
      role="presentation"
      viewBox={`0 0 ${chartWidth} ${chartHeight}`}
    >
      {stages.slice(1).map((stage, index) => {
        const position = segmentLength * (index + 1) + gap * index + gap / 2;

        return (
          <line
            key={stage.label}
            stroke={lineColor}
            strokeOpacity={lineOpacity}
            strokeWidth={lineWidth}
            x1={isHorizontal ? position : 0}
            x2={isHorizontal ? position : chartWidth}
            y1={isHorizontal ? 0 : position}
            y2={isHorizontal ? chartHeight : position}
          />
        );
      })}
    </svg>
  );
}

export function FunnelChart({
  data,
  orientation = "horizontal",
  color = "var(--color-chart-1)",
  layers = 3,
  className,
  style,
  showPercentage,
  showValues,
  showLabels,
  hoveredIndex: hoveredIndexProp,
  onHoverChange,
  formatPercentage,
  formatValue,
  staggerDelay = 0.12,
  enterTransition,
  gap = 4,
  renderPattern,
  edges = "curved",
  labelLayout,
  labelOrientation,
  labelAlign,
  grid: gridProp = false,
}: FunnelChartProps) {
  const [ref, { h: H, w: W }] = useElementBox();

  const [hoveredIndex, setHoveredIndex] = useHoveredStage(
    hoveredIndexProp,
    onHoverChange
  );

  const [first] = data;

  if (!first) {
    return null;
  }

  const max = first.value;
  const n = data.length;
  const norms = data.map((d) => d.value / max);
  const horiz = orientation === "horizontal";

  const totalGap = gap * (n - 1);
  const segW = (W - (horiz ? totalGap : 0)) / n;
  const segH = (H - (horiz ? 0 : totalGap)) / n;

  const gridProps =
    gridProp === false
      ? null
      : {
          ...(isObject(gridProp) ? gridProp : undefined),
          chartHeight: H,
          chartWidth: W,
          gap,
          isHorizontal: horiz,
          segmentLength: horiz ? segW : segH,
          stages: data,
        };

  const aspectRatioStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-aspect-ratio": horiz ? "2.2 / 1" : "1 / 1.8",
    ...style,
  };

  const gapStyle: React.CSSProperties & Record<`--${string}`, string | number> =
    { "--chart-gap": `${gap}px` };

  return (
    <div
      className={cn(
        "relative aspect-(--chart-aspect-ratio) w-full overflow-visible select-none",
        className
      )}
      ref={ref}
      style={aspectRatioStyle}
    >
      {W > 0 && H > 0 && (
        <>
          {gridProps ? <FunnelGridBands {...gridProps} /> : null}

          <div
            className={cn(
              "absolute inset-0 flex gap-(--chart-gap) overflow-visible",
              horiz ? "flex-row" : "flex-col"
            )}
            style={gapStyle}
          >
            {data.map((stage, i) => {
              const normStart = norms[i] ?? 0;
              const normEnd = norms[Math.min(i + 1, n - 1)] ?? 0;

              return (
                <FunnelSegment
                  color={stage.gradient?.[0]?.color ?? stage.color ?? color}
                  cross={horiz ? H : W}
                  dimmed={hoveredIndex !== null && hoveredIndex !== i}
                  enterTransition={enterTransition}
                  gradientStops={stage.gradient}
                  horizontal={horiz}
                  hovered={hoveredIndex === i}
                  index={i}
                  key={stage.label}
                  layers={layers}
                  length={horiz ? segW : segH}
                  normEnd={normEnd}
                  normStart={normStart}
                  renderPattern={renderPattern}
                  staggerDelay={staggerDelay}
                  straight={edges === "straight"}
                />
              );
            })}
          </div>

          {gridProps ? <FunnelGridLines {...gridProps} /> : null}

          {data.map((stage, i) => {
            const pct = (stage.value / max) * 100;

            const labelBox = horiz
              ? { height: H, left: (segW + gap) * i, top: 0, width: segW }
              : { height: segH, left: 0, top: (segH + gap) * i, width: W };

            const isDimmed = hoveredIndex !== null && hoveredIndex !== i;

            return (
              <motion.div
                animate={{ opacity: isDimmed ? 0.4 : 1 }}
                className="absolute z-20 cursor-pointer"
                key={`lbl-${stage.label}`}
                onMouseEnter={() => {
                  setHoveredIndex(i);
                }}
                onMouseLeave={() => {
                  setHoveredIndex(null);
                }}
                style={{
                  height: labelBox.height,
                  left: labelBox.left,
                  top: labelBox.top,
                  width: labelBox.width,
                }}
                transition={{ damping: 24, stiffness: 300, type: "spring" }}
              >
                <SegmentLabel
                  align={labelAlign}
                  formatPercentage={formatPercentage}
                  formatValue={formatValue}
                  index={i}
                  isHorizontal={horiz}
                  layout={labelLayout}
                  orientation={labelOrientation}
                  pct={pct}
                  showLabels={showLabels}
                  showPercentage={showPercentage}
                  showValues={showValues}
                  stage={stage}
                  staggerDelay={staggerDelay}
                />
              </motion.div>
            );
          })}
        </>
      )}
    </div>
  );
}

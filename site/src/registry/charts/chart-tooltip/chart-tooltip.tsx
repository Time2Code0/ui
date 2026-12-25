"use client";

import type { SpringConfig } from "../chart-core/chart-config-context";
import type {
  BandConfig,
  LineConfig,
  Margin,
  TooltipData,
} from "../chart-core/chart-context";
import type { ChartDatum } from "../chart-utils/chart-data";
import type { TooltipRow } from "./tooltip-content";
import type { IndicatorFadeEdges } from "./tooltip-indicator";

import { memo, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";

import { motion, useSpring } from "motion/react";

import {
  resolveTooltipBoxMotion,
  useChartConfig,
} from "../chart-core/chart-config-context";
import {
  chartCssVars,
  useChart,
  useChartPortalContainer,
  useChartStable,
} from "../chart-core/chart-context";
import { readNumber } from "../chart-utils/chart-data";
import { formatBandRange, weekdayDateFmt } from "../chart-utils/formatters";
import { isFunction, isNumber, isString } from "../chart-utils/type-guards";
import { DateTicker } from "./date-ticker";
import { TooltipBox } from "./tooltip-box";
import { TooltipContent } from "./tooltip-content";
import { TooltipDot } from "./tooltip-dot";
import { TooltipIndicator } from "./tooltip-indicator";

export interface ChartTooltipProps {
  /**
   * Tooltip panel background color (CSS variable or color value).
   * @default var(--color-background)
   */
  backgroundColor?: string;
  /** Per-chart override for the floating-panel spring. */
  boxSpringConfig?: SpringConfig;
  /** Additional content to show below rows (e.g., markers) */
  children?: React.ReactNode;
  /** Custom class name */
  className?: string;
  /** Custom content renderer for the tooltip box */
  content?: (props: { point: ChartDatum; index: number }) => React.ReactNode;
  /**
   * Spring damping for the floating tooltip panel when `matchCrosshair` is `false`.
   * `0` disables spring motion (instant).
   * @default 20
   */
  damping?: number;
  /** Optional labels aligned with chart data for the x-axis ticker. */
  dateLabels?: string[];
  /**
   * Override tooltip dot fill. When omitted and `rows` is set, dot colors match row colors.
   * When a function, receives the hovered point and line config.
   */
  dotColor?: string | ((point: ChartDatum, line: LineConfig) => string);
  /** `dot` variant: halo opacity (0–1). @default 0.3 */
  dotHaloOpacity?: number;
  /**
   * `dot` variant: halo radius as a multiple of the core radius. `0` hides the halo.
   * @default 2.6
   */
  dotHaloScale?: number;
  /** Ring corner radius as a fraction of side length (0 = square, 0.5 = circle). */
  dotRadiusFraction?: number;
  /** Multiplier applied to the computed dot / ring pixel radius. @default 1 */
  dotScale?: number;
  /** Dot core / ring radius in pixels. @default 5 */
  dotSize?: number;
  /**
   * Ring stroke width in pixels (default `1.5`). For the `dot` variant, draws a
   * background-colored outline around the core (default `0`, none).
   */
  dotStrokeWidth?: number;
  /**
   * Dot style: filled circle with a soft same-color halo, or transparent ring.
   * @default "dot"
   */
  dotVariant?: "dot" | "ring";
  /** Fade the panel out when hover ends. @default true */
  exit?: boolean;
  /**
   * Color for the crosshair/indicator line. When a function, receives the hovered point
   * (e.g. for candlestick: match candle color from close vs open).
   * @default --color-foreground
   */
  indicatorColor?: string | ((point: ChartDatum) => string);
  /** SVG stroke dash pattern for the crosshair. Omit for solid. */
  indicatorDasharray?: string;
  /** Vertical crosshair fade: `both`, `top`, `bottom`, or `none` (solid). @default "both" */
  indicatorFadeEdges?: IndicatorFadeEdges;
  /** Crosshair fade zone size (% of height). @default 10 */
  indicatorFadeLength?: number;
  /**
   * When `true`, the floating panel uses the crosshair spring and stays in sync.
   * When `false`, panel follow uses `damping`.
   * @default false
   */
  matchCrosshair?: boolean;
  /** Inline styles for the tooltip panel (background, blur, etc.). */
  panelStyle?: React.CSSProperties;
  /** Custom row renderer - return array of TooltipRow */
  rows?: (point: ChartDatum) => TooltipRow[];
  /**
   * Whether to show the crosshair indicator line. Defaults to `true` for
   * line / area / composed / scatter charts, `false` inside `BarChart`
   * (vertical and horizontal) and `ScatterChart` with `jitter` (hover snaps to
   * the nearest point, not a date) — pass `showCrosshair` to opt in.
   */
  showCrosshair?: boolean;
  /** Whether to show the date pill at bottom. @default true */
  showDatePill?: boolean;
  /** Whether to show dots on the lines. @default true */
  showDots?: boolean;
  /** Per-chart override for the crosshair / dot / date-pill spring. */
  springConfig?: SpringConfig;
}

interface ChartTooltipInnerProps extends ChartTooltipProps {
  container: HTMLElement;
}

function resolveActivePoint(
  tooltipData: TooltipData | null,
  lines: LineConfig[]
) {
  if (!tooltipData) {
    return null;
  }

  const { activeDataKey, xPositions, yPositions } = tooltipData;
  const hasY = (line: LineConfig) => yPositions[line.dataKey] !== undefined;

  const line =
    lines.find((l) => l.dataKey === activeDataKey && hasY(l)) ??
    lines.find(hasY);

  const y = line ? yPositions[line.dataKey] : undefined;

  if (!line || y === undefined) {
    return null;
  }

  return {
    index: lines.indexOf(line),
    line,
    x: xPositions?.[line.dataKey] ?? tooltipData.x,
    y,
  };
}

function resolveBoxPlacement({
  activePoint,
  tooltipData,
  lines,
  margin,
  isHorizontal,
  xWithMargin,
}: {
  activePoint: ReturnType<typeof resolveActivePoint>;
  tooltipData: TooltipData | null;
  lines: LineConfig[];
  margin: Margin;
  isHorizontal: boolean;
  xWithMargin: number;
}) {
  if (activePoint) {
    return {
      flipX: xWithMargin,
      replayOnFlip: false,
      x: activePoint.x + margin.left,
      y: activePoint.y + margin.top,
    };
  }

  if (isHorizontal) {
    const firstLineDataKey = lines[0]?.dataKey;

    const firstLineY =
      firstLineDataKey !== undefined && firstLineDataKey !== ""
        ? (tooltipData?.yPositions[firstLineDataKey] ?? 0)
        : 0;

    return { x: xWithMargin, y: firstLineY + margin.top };
  }

  return { top: margin.top, x: xWithMargin, y: margin.top };
}

function DatePillTrackerInner({
  labels,
  currentIndex,
  xWithMargin,
  discreteInteraction,
  springConfig,
  visible,
}: DatePillTrackerProps) {
  const { tooltipSpring } = useChartConfig();
  const effectiveSpring = springConfig ?? tooltipSpring;
  const animatedX = useSpring(xWithMargin, effectiveSpring);

  if (!discreteInteraction) {
    animatedX.set(xWithMargin);
  }

  useEffect(() => {
    animatedX.set(xWithMargin);
  }, [animatedX, xWithMargin]);

  return (
    <motion.div
      className="pointer-events-none absolute bottom-1 z-50 w-max -translate-x-1/2"
      style={{
        left: discreteInteraction ? xWithMargin : animatedX,
      }}
    >
      <DateTicker
        currentIndex={currentIndex}
        labels={labels}
        visible={visible}
      />
    </motion.div>
  );
}

// WARNING: mount the inner component only while visible, or its spring starts at the margin instead of the cursor.
function DatePillTracker(props: DatePillTrackerProps) {
  if (!(props.enabled && props.visible && props.labels.length > 0)) {
    return null;
  }

  return <DatePillTrackerInner {...props} />;
}

function TooltipOverlay({ children }: { children: React.ReactNode }) {
  const { margin } = useChartStable();

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-visible"
      height="100%"
      width="100%"
    >
      <g transform={`translate(${margin.left},${margin.top})`}>{children}</g>
    </svg>
  );
}

function getBandDots(lines: LineConfig[], bands: BandConfig[]) {
  const lineKeys = new Set(lines.map((line) => line.dataKey));
  const dots = new Map<string, string>();

  for (const { color, lowerKey, upperKey } of bands) {
    for (const key of [upperKey, lowerKey]) {
      if (!(lineKeys.has(key) || dots.has(key))) {
        dots.set(key, color);
      }
    }
  }

  return [...dots];
}

interface TooltipDotsProps extends Pick<
  ChartTooltipProps,
  | "dotColor"
  | "dotHaloOpacity"
  | "dotHaloScale"
  | "dotRadiusFraction"
  | "dotScale"
  | "dotSize"
  | "dotStrokeWidth"
  | "dotVariant"
  | "springConfig"
> {
  activePoint: ReturnType<typeof resolveActivePoint>;
  bands: BandConfig[];
  rows?: TooltipRow[];
  tooltipData: TooltipData;
}

function TooltipDots({
  activePoint,
  bands,
  dotColor,
  dotHaloOpacity,
  dotHaloScale,
  dotRadiusFraction,
  dotScale = 1,
  dotSize = 5,
  dotStrokeWidth,
  dotVariant = "dot",
  rows,
  springConfig,
  tooltipData,
}: TooltipDotsProps) {
  const { bandWidth, lines, nearestPointHover, squareSnap } = useChart();
  const bandDots = useMemo(() => getBandDots(lines, bands), [lines, bands]);
  const isRing = dotVariant === "ring";
  let size = dotSize;

  if (isRing && bandWidth !== undefined && bandWidth > 0 && lines.length > 0) {
    const gap = squareSnap?.groupGap ?? (lines.length > 1 ? 4 : 0);
    size = (bandWidth - gap * (lines.length - 1)) / lines.length / 2;
  }

  const dotProps = {
    cornerRadiusFraction: isRing ? dotRadiusFraction : undefined,
    haloOpacity: dotHaloOpacity,
    haloScale: dotHaloScale,
    size: size * dotScale,
    springConfig,
    strokeColor: chartCssVars.background,
    strokeWidth: dotStrokeWidth,
    variant: dotVariant,
    visible: true,
  };

  const getLineColor = (line: LineConfig, index: number) => {
    const rowColor = rows?.[index]?.color;

    if (rowColor !== undefined && rowColor !== "") {
      return rowColor;
    }

    if (isFunction(dotColor)) {
      return dotColor(tooltipData.point, line);
    }

    return dotColor ?? line.stroke;
  };

  const { x, xPositions, yPositions } = tooltipData;

  const bandDotNodes = bandDots.map(([key, color]) => {
    const y = yPositions[key];

    return y === undefined ? null : (
      <TooltipDot
        {...dotProps}
        color={isString(dotColor) ? dotColor : color}
        key={`band-${key}`}
        x={x}
        y={y}
      />
    );
  });

  if (nearestPointHover === true) {
    return (
      <>
        {activePoint ? (
          <TooltipDot
            {...dotProps}
            color={getLineColor(activePoint.line, activePoint.index)}
            x={activePoint.x}
            y={activePoint.y}
          />
        ) : null}
        {bandDotNodes}
      </>
    );
  }

  return (
    <>
      {lines.map((line, index) => (
        <TooltipDot
          {...dotProps}
          color={getLineColor(line, index)}
          key={line.dataKey}
          x={xPositions?.[line.dataKey] ?? x}
          y={yPositions[line.dataKey] ?? 0}
        />
      ))}
      {bandDotNodes}
    </>
  );
}

function resolveIndicatorFade(
  dasharray: string | undefined,
  fadeEdges: IndicatorFadeEdges = "both"
) {
  return dasharray !== undefined && dasharray !== "" ? "none" : fadeEdges;
}

const ChartTooltipInner = memo(
  ({
    showDatePill = true,
    showCrosshair: showCrosshairProp,
    showDots = true,
    dotVariant,
    dotSize,
    dotHaloScale,
    dotHaloOpacity,
    dotRadiusFraction,
    dotScale,
    dotStrokeWidth,
    indicatorColor: indicatorColorProp,
    content,
    rows: rowsRenderer,
    dotColor,
    children,
    className,
    container,
    springConfig,
    matchCrosshair = false,
    damping,
    indicatorDasharray,
    indicatorFadeEdges,
    indicatorFadeLength,
    boxSpringConfig,
    panelStyle,
    backgroundColor,
    dateLabels: dateLabelsProp,
    exit,
  }: ChartTooltipInnerProps) => {
    const {
      tooltipData,
      width,
      height,
      innerHeight,
      margin,
      columnWidth,
      lines,
      bands,
      xAccessor,
      dateLabels: contextDateLabels,
      containerRef,
      orientation,
      barXAccessor,
      nearestPointHover,
    } = useChart();

    const tooltipBands = useMemo(
      () => (bands ?? []).filter((band) => band.showInTooltip),
      [bands]
    );

    const { tooltipSpring } = useChartConfig();
    const dateLabels = dateLabelsProp ?? contextDateLabels;

    const isHorizontal = orientation === "horizontal";

    const showCrosshair =
      showCrosshairProp ??
      (barXAccessor === undefined && nearestPointHover !== true);

    const discreteInteraction = dateLabels.length > 60;

    const boxMotion = useMemo(() => {
      if (boxSpringConfig) {
        return {
          animate: !discreteInteraction,
          springConfig: boxSpringConfig,
        };
      }

      if (matchCrosshair) {
        return {
          animate: !discreteInteraction,
          springConfig: springConfig ?? tooltipSpring,
        };
      }

      return resolveTooltipBoxMotion(damping);
    }, [
      boxSpringConfig,
      damping,
      discreteInteraction,
      matchCrosshair,
      springConfig,
      tooltipSpring,
    ]);

    const visible = tooltipData !== null;
    const x = tooltipData?.x ?? 0;
    const xWithMargin = x + margin.left;

    const activePoint =
      nearestPointHover === true
        ? resolveActivePoint(tooltipData, lines)
        : null;

    const boxPlacement = resolveBoxPlacement({
      activePoint,
      isHorizontal,
      lines,
      margin,
      tooltipData,
      xWithMargin,
    });

    const tooltipRows = useMemo(() => {
      if (!tooltipData) {
        return [];
      }

      if (rowsRenderer) {
        return rowsRenderer(tooltipData.point);
      }

      const rowLines =
        nearestPointHover === true
          ? lines.filter((line) => isNumber(tooltipData.point[line.dataKey]))
          : lines;

      const rows: TooltipRow[] = rowLines.map((line) => ({
        color: line.stroke,
        label: line.dataKey,
        value: readNumber(tooltipData.point, line.dataKey) ?? 0,
      }));

      for (const band of tooltipBands) {
        const value = formatBandRange(
          tooltipData.point,
          band.upperKey,
          band.lowerKey
        );

        if (value !== null) {
          rows.push({ color: band.color, label: band.label, value });
        }
      }

      return rows;
    }, [tooltipData, lines, tooltipBands, rowsRenderer, nearestPointHover]);

    const indicatorColor = useMemo(() => {
      if (indicatorColorProp === undefined) {
        return chartCssVars.crosshair;
      }

      if (isFunction(indicatorColorProp)) {
        return tooltipData
          ? indicatorColorProp(tooltipData.point)
          : chartCssVars.crosshair;
      }

      return indicatorColorProp;
    }, [indicatorColorProp, tooltipData]);

    const title = useMemo(() => {
      if (!tooltipData) {
        return "";
      }

      if (barXAccessor) {
        return barXAccessor(tooltipData.point);
      }

      return weekdayDateFmt.format(xAccessor(tooltipData.point));
    }, [tooltipData, barXAccessor, xAccessor]);

    const tooltipContent = (
      <>
        {showCrosshair && (
          <TooltipOverlay>
            <TooltipIndicator
              animate={!discreteInteraction}
              colorEdge={indicatorColor}
              colorMid={indicatorColor}
              columnWidth={columnWidth}
              fadeEdges={resolveIndicatorFade(
                indicatorDasharray,
                indicatorFadeEdges
              )}
              fadeLength={indicatorFadeLength}
              height={innerHeight}
              springConfig={springConfig}
              strokeDasharray={indicatorDasharray}
              visible={visible}
              width="line"
              x={x}
            />
          </TooltipOverlay>
        )}

        {showDots && tooltipData && !isHorizontal ? (
          <TooltipOverlay>
            <TooltipDots
              activePoint={activePoint}
              bands={tooltipBands}
              dotColor={dotColor}
              dotHaloOpacity={dotHaloOpacity}
              dotHaloScale={dotHaloScale}
              dotRadiusFraction={dotRadiusFraction}
              dotScale={dotScale}
              dotSize={dotSize}
              dotStrokeWidth={dotStrokeWidth}
              dotVariant={dotVariant}
              rows={rowsRenderer ? tooltipRows : undefined}
              springConfig={springConfig}
              tooltipData={tooltipData}
            />
          </TooltipOverlay>
        ) : null}

        <TooltipBox
          animate={boxMotion.animate}
          backgroundColor={backgroundColor}
          className={className}
          containerHeight={height}
          containerRef={containerRef}
          containerWidth={width}
          exit={exit}
          panelStyle={panelStyle}
          springConfig={boxMotion.springConfig}
          {...boxPlacement}
          visible={visible}
        >
          {content ? (
            tooltipData &&
            content({ index: tooltipData.index, point: tooltipData.point })
          ) : (
            <TooltipContent rows={tooltipRows} title={title}>
              {children}
            </TooltipContent>
          )}
        </TooltipBox>

        <DatePillTracker
          currentIndex={tooltipData?.index ?? 0}
          discreteInteraction={discreteInteraction}
          enabled={showDatePill && !isHorizontal}
          labels={dateLabels}
          springConfig={springConfig}
          visible={visible}
          xWithMargin={xWithMargin}
        />
      </>
    );

    return createPortal(tooltipContent, container);
  }
);

ChartTooltipInner.displayName = "ChartTooltipInner";

export function ChartTooltip(props: ChartTooltipProps) {
  const { containerRef } = useChartStable();

  const container = useChartPortalContainer(containerRef);

  if (!container) {
    return null;
  }

  return <ChartTooltipInner {...props} container={container} />;
}

ChartTooltip.displayName = "ChartTooltip";

interface DatePillTrackerProps {
  currentIndex: number;
  discreteInteraction: boolean;
  enabled: boolean;
  labels: string[];
  springConfig?: SpringConfig;
  visible: boolean;
  xWithMargin: number;
}

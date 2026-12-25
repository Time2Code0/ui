"use client";

import type { CurveFactory } from "d3-shape";
import type { LoadingStyle } from "../chart-core/chart-phase";
import type { SeriesPointMarkerStyle } from "../chart-series-markers/series-point-marker";
import type { LineLoadingPulseMode } from "../chart-series/series-loading-pulse";
import type { ChartDatum } from "../chart-utils/chart-data";
import type { FadeEdges } from "../chart-utils/fade-edges";

import { useId, useMemo, useRef } from "react";

import { curveMonotoneX } from "d3-shape";

import {
  chartCssVars,
  useChartStable,
  useYScale,
} from "../chart-core/chart-context";
import { isSeriesContentPhase } from "../chart-core/chart-phase";
import { areaPath, linePath } from "../chart-core/line-path";
import {
  resolveMarkerColors,
  SeriesMarkers,
} from "../chart-series-markers/series-markers";
import {
  resolveDashTailBounds,
  SeriesDashTailOverlay,
  usePathStrokeMetrics,
} from "../chart-series/series-dash-tail";
import { SeriesHighlightLayer } from "../chart-series/series-highlight";
import { SeriesHoverDim } from "../chart-series/series-hover-dim";
import {
  SeriesLoadingOverlays,
  useSeriesLoadingPulse,
} from "../chart-series/series-loading-pulse";
import {
  fadeGradientStops,
  resolveFadeSides,
  viewportFadeGradientAttrs,
} from "../chart-utils/fade-edges";
import { isNumber } from "../chart-utils/type-guards";

export interface AreaProps {
  /** Whether to animate the area. @default true */
  animate?: boolean;
  /** Curve function. @default curveMonotoneX */
  curve?: CurveFactory;
  /** Dash pattern for the tail segment when `dashFromIndex` is set. @default "6,4" */
  dashArray?: string;
  /**
   * Data index from which the line stroke becomes dashed (inclusive).
   * Useful for projecting incomplete periods, e.g. dashed from yesterday through today.
   */
  dashFromIndex?: number;
  /** Key in data to use for y values */
  dataKey: string;
  /**
   * Fade the area fill (and stroke) toward transparent at the chart edges.
   * - `true` fades both edges, `false` disables the fade entirely.
   * - `"left"` / `"right"` fades only that side — useful when the opposite
   *   edge butts up against another element you don't want to fade into.
   * @default false
   */
  fadeEdges?: FadeEdges;
  /** Fade value labels with the chart edges. @default false */
  fadeValueLabels?: boolean;
  /** Fill color for the area gradient start. @default var(--color-chart-1) */
  fill?: string;
  /** Fill opacity at the top of the area. @default 0.4 */
  fillOpacity?: number;
  /**
   * Vertical extent of the fill gradient (0–1). `1` fades across the full
   * height; lower values compress the gradient toward the top.
   */
  gradientSpan?: number;
  /** Gradient opacity at bottom (0 = fully transparent). @default 0 */
  gradientToOpacity?: number;
  /**
   * Show the loading pulse overlay. Follows the chart loading phase by
   * default; set `false` to disable even during loading.
   */
  loading?: boolean;
  loadingPulseMode?: LineLoadingPulseMode;
  /** Pulse stroke color while chart is loading. @default var(--color-foreground) */
  loadingStroke?: string;
  /** Pulse stroke opacity while chart is loading. @default 0.5 */
  loadingStrokeOpacity?: number;
  /**
   * Loading animation while the chart is in loading status: the default
   * traveling `"pulse"`, or a diagonal `"sweep"` shimmer across the skeleton
   * area.
   * @default "pulse"
   */
  loadingStyle?: LoadingStyle;
  /** Marker styling (same options as Scatter). */
  markers?: SeriesPointMarkerStyle;
  /** Whether to show highlight segment on hover. @default true */
  showHighlight?: boolean;
  /** Whether to show the stroke line. @default true */
  showLine?: boolean;
  /** Render scatter-style circle markers at each data point. @default false */
  showMarkers?: boolean;
  /** Show smart formatted values above data points. @default false */
  showValue?: boolean;
  /** Stroke color for the line. @default fill */
  stroke?: string;
  /** Stroke width. @default 2 */
  strokeWidth?: number;
  /** Text color for values displayed above data points. @default stroke */
  valueLabelColor?: string;
  /**
   * Format values displayed above data points. Defaults to English integer formatting.
   */
  valueLabelFormatter?: (value: number) => string;
  /**
   * Maximum labels per series. `0` hides labels; when omitted, the count follows the available width.
   */
  valueLabelMaxCount?: number;
  /** Preferred minimum labels per series, subject to available space. @default 2 */
  valueLabelMinCount?: number;
  /** Y-scale group id (Recharts `yAxisId`). @default "left" */
  yAxisId?: string | number;
}

function AreaGradientDefs({
  gradientId,
  strokeGradientId,
  edgeMaskId,
  edgeGradientId,
  fill,
  fillOpacity,
  gradientToOpacity = 0,
  gradientSpan = 1,
  resolvedStroke,
  isPatternFill,
  fadeEdges,
  innerWidth,
  innerHeight,
}: AreaGradientDefsProps) {
  const sides = resolveFadeSides(fadeEdges);
  const strokeStops = sides.any ? fadeGradientStops(sides) : null;
  const showEdgeMask = sides.any && !isPatternFill;
  const edgeStops = showEdgeMask ? fadeGradientStops(sides) : null;
  const span = Math.min(1, Math.max(0.01, gradientSpan));
  const midOffset = `${span * 100}%`;

  return (
    <defs>
      {isPatternFill ? null : (
        <linearGradient id={gradientId} x1="0%" x2="0%" y1="0%" y2="100%">
          <stop offset="0%" stopColor={fill} stopOpacity={fillOpacity} />
          <stop
            offset={midOffset}
            stopColor={fill}
            stopOpacity={gradientToOpacity}
          />
          {span < 1 ? (
            <stop
              offset="100%"
              stopColor={fill}
              stopOpacity={gradientToOpacity}
            />
          ) : null}
        </linearGradient>
      )}

      {strokeStops ? (
        <linearGradient
          id={strokeGradientId}
          {...viewportFadeGradientAttrs(innerWidth)}
        >
          {strokeStops.map((stop) => (
            <stop
              key={stop.offset}
              offset={stop.offset}
              stopColor={resolvedStroke}
              stopOpacity={stop.opacity}
            />
          ))}
        </linearGradient>
      ) : null}

      {edgeStops ? (
        <>
          <linearGradient
            id={edgeGradientId}
            {...viewportFadeGradientAttrs(innerWidth)}
          >
            {edgeStops.map((stop) => (
              <stop
                key={stop.offset}
                offset={stop.offset}
                stopColor="var(--color-white)"
                stopOpacity={stop.opacity}
              />
            ))}
          </linearGradient>
          <mask id={edgeMaskId}>
            <rect
              fill={`url(#${edgeGradientId})`}
              height={innerHeight}
              width={innerWidth}
              x="0"
              y="0"
            />
          </mask>
        </>
      ) : null}
    </defs>
  );
}

interface AreaSeriesLayersProps extends Pick<
  AreaProps,
  "dashArray" | "dashFromIndex" | "dataKey" | "yAxisId"
> {
  areaFill: string | null;
  curve: CurveFactory;
  pathD: string | null;
  pathLength: number;
  pathRef: React.RefObject<SVGPathElement | null>;
  showLine: boolean;
  showLoadingPulse: boolean;
  strokePaint: string;
  strokeWidth: number;
}

function AreaSeriesLayers({
  areaFill,
  curve,
  dashArray = "6,4",
  dashFromIndex,
  dataKey,
  pathD,
  pathLength,
  pathRef,
  showLine,
  showLoadingPulse,
  strokePaint,
  strokeWidth,
  yAxisId,
}: AreaSeriesLayersProps) {
  const {
    chartPhase,
    data,
    innerHeight,
    innerWidth,
    renderData,
    xAccessor,
    xScale,
  } = useChartStable();

  const yScale = useYScale(yAxisId);
  const showSeriesContent = isSeriesContentPhase(chartPhase);
  const showStroke = showSeriesContent && showLine;
  const shouldMeasurePath = showLine && (showSeriesContent || showLoadingPulse);
  const hasDashTail = resolveDashTailBounds(dashFromIndex, data.length);
  const x = (d: ChartDatum) => xScale(xAccessor(d)) ?? 0;

  const y = (d: ChartDatum) => {
    const value = d[dataKey];

    return isNumber(value) ? (yScale(value) ?? 0) : 0;
  };

  return (
    <>
      {showSeriesContent && areaFill !== null ? (
        <path
          d={areaPath(renderData, { curve, x, y, yScale })}
          fill={areaFill}
        />
      ) : null}

      {shouldMeasurePath ? (
        <path
          d={linePath(renderData, { curve, x, y })}
          fill="none"
          ref={pathRef}
          stroke={showStroke && !hasDashTail ? strokePaint : "transparent"}
          strokeLinecap="round"
          strokeWidth={strokeWidth}
        />
      ) : null}

      {showStroke ? (
        <SeriesDashTailOverlay
          dashArray={dashArray}
          dashFromIndex={dashFromIndex}
          data={data}
          innerHeight={innerHeight}
          innerWidth={innerWidth}
          pathD={pathD}
          pathLength={pathLength}
          stroke={strokePaint}
          strokeWidth={strokeWidth}
          xAccessor={xAccessor}
          xScale={xScale}
        />
      ) : null}
    </>
  );
}

function resolveAreaFill(fill: string, opacity: number, gradientId: string) {
  if (fill.startsWith("url(")) {
    return fill;
  }

  return opacity > 0 ? `url(#${gradientId})` : null;
}

export function Area({
  dataKey,
  yAxisId,
  fill = chartCssVars.linePrimary,
  fillOpacity = 0.4,
  stroke,
  strokeWidth = 2,
  curve = curveMonotoneX,
  animate,
  showLine = true,
  showHighlight = true,
  gradientToOpacity,
  gradientSpan,
  fadeEdges = false,
  showMarkers = false,
  markers,
  dashFromIndex,
  dashArray,
  loading,
  loadingStroke,
  loadingStrokeOpacity,
  loadingPulseMode,
  loadingStyle,
}: AreaProps) {
  const {
    renderData,
    innerHeight,
    innerWidth,
    lines,
    chartPhase,
    notifyLoadingPulseComplete,
  } = useChartStable();

  const {
    handleLoadingPulseComplete,
    pulseEpoch,
    pulseMode,
    showLoadingPulse,
  } = useSeriesLoadingPulse({
    chartPhase,
    loading,
    loadingPulseMode,
    notifyLoadingPulseComplete,
  });

  const showSeriesContent = isSeriesContentPhase(chartPhase);

  const seriesIndex = useMemo(() => {
    const index = lines.findIndex((line) => line.dataKey === dataKey);

    return index === -1 ? 0 : index;
  }, [lines, dataKey]);

  const pathRef = useRef<SVGPathElement>(null);

  const { pathLength, pathD } = usePathStrokeMetrics(pathRef, [
    renderData,
    innerWidth,
    dashFromIndex,
    showLine,
    showSeriesContent,
    showLoadingPulse,
  ]);

  const uniqueId = useId();
  const gradientId = `area-gradient-${dataKey}-${uniqueId}`;
  const strokeGradientId = `area-stroke-gradient-${dataKey}-${uniqueId}`;
  const edgeMaskId = `area-edge-mask-${dataKey}-${uniqueId}`;
  const edgeGradientId = `${edgeMaskId}-gradient`;

  const isPatternFill = fill.startsWith("url(");

  const resolvedStroke =
    stroke ?? (isPatternFill ? chartCssVars.linePrimary : fill);

  const hasFadedEdges = resolveFadeSides(fadeEdges).any;
  const useViewportEdgeFade = hasFadedEdges && !isPatternFill;

  const highlightEnabled =
    showHighlight && showLine && !showLoadingPulse && showSeriesContent;

  const seriesLayers = (
    <AreaSeriesLayers
      areaFill={resolveAreaFill(fill, fillOpacity, gradientId)}
      curve={curve}
      dashArray={dashArray}
      dashFromIndex={dashFromIndex}
      dataKey={dataKey}
      pathD={pathD}
      pathLength={pathLength}
      pathRef={pathRef}
      showLine={showLine}
      showLoadingPulse={showLoadingPulse}
      strokePaint={
        hasFadedEdges && isPatternFill
          ? `url(#${strokeGradientId})`
          : resolvedStroke
      }
      strokeWidth={strokeWidth}
      yAxisId={yAxisId}
    />
  );

  return (
    <>
      <AreaGradientDefs
        edgeGradientId={edgeGradientId}
        edgeMaskId={edgeMaskId}
        fadeEdges={fadeEdges}
        fill={fill}
        fillOpacity={fillOpacity}
        gradientId={gradientId}
        gradientSpan={gradientSpan}
        gradientToOpacity={gradientToOpacity}
        innerHeight={innerHeight}
        innerWidth={innerWidth}
        isPatternFill={isPatternFill}
        resolvedStroke={resolvedStroke}
        strokeGradientId={strokeGradientId}
      />

      <SeriesHoverDim
        dimOpacity={0.6}
        enabled={showHighlight}
        seriesIndex={seriesIndex}
      >
        {useViewportEdgeFade ? (
          <g mask={`url(#${edgeMaskId})`}>{seriesLayers}</g>
        ) : (
          seriesLayers
        )}
      </SeriesHoverDim>

      <SeriesHighlightLayer
        enabled={highlightEnabled}
        height={innerHeight}
        pathRef={pathRef}
        stroke={resolvedStroke}
        strokeWidth={strokeWidth}
      />

      {showMarkers && showSeriesContent ? (
        <SeriesMarkers
          animate={animate}
          dataKey={dataKey}
          {...markers}
          {...resolveMarkerColors(markers, resolvedStroke)}
        />
      ) : null}

      <SeriesLoadingOverlays
        curve={curve}
        handleLoadingPulseComplete={handleLoadingPulseComplete}
        innerWidth={innerWidth}
        loadingStroke={loadingStroke}
        loadingStrokeOpacity={loadingStrokeOpacity}
        loadingStyle={loadingStyle}
        pathD={pathD}
        pulseEpoch={pulseEpoch}
        pulseMode={pulseMode}
        showLoadingPulse={showLoadingPulse}
        strokeWidth={strokeWidth}
        withArea
      />
    </>
  );
}

Area.displayName = "Area";

interface AreaGradientDefsProps {
  edgeGradientId: string;
  edgeMaskId: string;
  fadeEdges: FadeEdges;
  fill: string;
  fillOpacity: number;
  gradientId: string;
  gradientSpan?: number;
  gradientToOpacity?: number;
  innerHeight: number;
  innerWidth: number;
  isPatternFill: boolean;
  resolvedStroke: string;
  strokeGradientId: string;
}

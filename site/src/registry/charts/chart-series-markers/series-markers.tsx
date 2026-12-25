"use client";

import type { ReactNode } from "react";
import type { ChartDatum } from "../chart-utils/chart-data";
import type { SeriesPointMarkerStyle } from "./series-point-marker";

import { useCallback, useMemo } from "react";

import {
  defaultScatterColors,
  useChartHover,
  useChartStable,
  useYScale,
} from "../chart-core/chart-context";
import { useChartLegendHover } from "../chart-core/legend-hover";
import { clipRevealTransition } from "../chart-utils/animation";
import { isNumber } from "../chart-utils/type-guards";
import {
  getSeriesMarkerVisualExtent,
  SeriesPointMarker,
  StaticSeriesPointMarker,
} from "./series-point-marker";

export interface SeriesMarkersProps extends SeriesPointMarkerStyle {
  /** Whether to animate markers with clip reveal. @default true */
  animate?: boolean;
  /** Key in data for y values */
  dataKey: string;
  /** Marker fill color. Defaults to series stroke or chart palette color. */
  fill?: string;
  /**
   * Optional per-point pixel offset (e.g. scatter jitter). Must be
   * deterministic for a given `(index, seriesIndex)` pair.
   */
  getPointOffset?: (
    index: number,
    seriesIndex: number
  ) => { x: number; y: number };
}

interface PointAt {
  cx: number;
  cy: number;
  index: number;
  revealDelay: number;
}

interface MarkerStyle {
  fill: string;
  outlineColor?: string;
  outlineWidth: number;
  radius: number;
  ringGap: number;
  stroke: string;
  strokeWidth: number;
}

function SeriesMarkersDimWrapper({
  enabled,
  inactiveOpacity,
  inactiveBlur,
  seriesIndex,
  children,
}: SeriesMarkersDimWrapperProps) {
  const { tooltipData } = useChartHover();
  const { hoveredIndex: legendHoveredIndex } = useChartLegendHover();

  const isLegendDimmed =
    legendHoveredIndex !== null && legendHoveredIndex !== seriesIndex;

  const dimBase = enabled && (tooltipData !== null || isLegendDimmed);

  return (
    <g
      opacity={dimBase ? inactiveOpacity : 1}
      // oxlint-disable-next-line shadcn/no-arbitrary-values -- the CSS keyword, Tailwind's own curve is a different one
      className="transition duration-150 ease-[ease-in-out]"
      filter={dimBase && inactiveBlur > 0 ? `blur(${inactiveBlur}px)` : "none"}
    >
      {children}
    </g>
  );
}

function SeriesMarkersActiveHighlight({
  dataKey,
  enabled,
  points,
  markerStyle,
  activeScale,
}: SeriesMarkersActiveHighlightProps) {
  const { tooltipData } = useChartHover();

  if (!enabled || tooltipData === null) {
    return null;
  }

  if (
    tooltipData.activeDataKey !== undefined &&
    tooltipData.activeDataKey !== dataKey
  ) {
    return null;
  }

  const activePoint = points.find((point) => point.index === tooltipData.index);

  if (!activePoint) {
    return null;
  }

  return (
    <StaticSeriesPointMarker
      cx={activePoint.cx}
      cy={activePoint.cy}
      scale={activeScale}
      {...markerStyle}
    />
  );
}

function seriesPaletteColor(index: number) {
  return (
    defaultScatterColors[index % defaultScatterColors.length] ??
    defaultScatterColors[0]
  );
}

/** Marker colors for a series: explicit marker props win over the series color. */
export function resolveMarkerColors(
  markers: Partial<Pick<SeriesMarkersProps, "fill" | "stroke">> | undefined,
  seriesColor: string
) {
  const fill = markers?.fill ?? seriesColor;

  return { fill, stroke: markers?.stroke ?? fill };
}

export function SeriesMarkers({
  dataKey,
  fill,
  stroke,
  strokeWidth = 2,
  ringGap = 2,
  outlineWidth = 0,
  outlineColor,
  radius = 5,
  animate = true,
  fadeOnHover = true,
  inactiveOpacity = 0.5,
  inactiveBlur = 2,
  enterBlur = 2,
  showActiveHighlight = true,
  getPointOffset,
}: SeriesMarkersProps) {
  const {
    data,
    xScale,
    innerWidth,
    enterTransition,
    animationDuration,
    revealEpoch,
    isLoaded,
    xAccessor,
    lines,
  } = useChartStable();

  const seriesIndex = useMemo(() => {
    const index = lines.findIndex((line) => line.dataKey === dataKey);

    return index === -1 ? 0 : index;
  }, [lines, dataKey]);

  const seriesConfig = lines[seriesIndex];
  const yScale = useYScale(seriesConfig?.yAxisId);

  const resolvedFill =
    fill ?? seriesConfig?.stroke ?? seriesPaletteColor(seriesIndex);

  const resolvedStroke = stroke ?? resolvedFill;

  const visualExtent = useMemo(
    () =>
      getSeriesMarkerVisualExtent({
        outlineWidth,
        radius,
        ringGap,
        showActiveHighlight,
        strokeWidth,
      }),
    [radius, strokeWidth, ringGap, outlineWidth, showActiveHighlight]
  );

  const revealDurationSec =
    clipRevealTransition(enterTransition).duration ?? animationDuration / 1000;

  const enterDuration = 0.5;
  const isRevealing = animate && !isLoaded;

  const getY = useCallback(
    (d: ChartDatum) => {
      const value = d[dataKey];

      return isNumber(value) ? (yScale(value) ?? 0) : null;
    },
    [dataKey, yScale]
  );

  const points = useMemo<PointAt[]>(
    () =>
      data.flatMap((d, index) => {
        const cy = getY(d);

        if (cy === null) {
          return [];
        }

        const offset = getPointOffset?.(index, seriesIndex);
        const cx = (xScale(xAccessor(d)) ?? 0) + (offset?.x ?? 0);
        const leadingEdge = Math.max(0, cx - visualExtent);

        const revealDelay =
          innerWidth > 0 && isRevealing
            ? (leadingEdge / innerWidth) * revealDurationSec
            : 0;

        return [{ cx, cy: cy + (offset?.y ?? 0), index, revealDelay }];
      }),
    [
      data,
      getY,
      xScale,
      xAccessor,
      innerWidth,
      isRevealing,
      revealDurationSec,
      visualExtent,
      getPointOffset,
      seriesIndex,
    ]
  );

  const markerStyle = useMemo<MarkerStyle>(
    () => ({
      fill: resolvedFill,
      outlineColor,
      outlineWidth,
      radius,
      ringGap,
      stroke: resolvedStroke,
      strokeWidth,
    }),
    [
      resolvedFill,
      resolvedStroke,
      strokeWidth,
      ringGap,
      outlineWidth,
      outlineColor,
      radius,
    ]
  );

  if (isRevealing) {
    return (
      <g>
        {points.map((point) => (
          <SeriesPointMarker
            cx={point.cx}
            cy={point.cy}
            dataKey={dataKey}
            enterBlur={enterBlur}
            enterDuration={enterDuration}
            index={point.index}
            key={`${dataKey}-${point.index}`}
            revealDelay={point.revealDelay}
            revealEpoch={revealEpoch ?? 0}
            {...markerStyle}
          />
        ))}
      </g>
    );
  }

  const baseMarkers = points.map((point) => (
    <StaticSeriesPointMarker
      cx={point.cx}
      cy={point.cy}
      key={`${dataKey}-${point.index}`}
      {...markerStyle}
    />
  ));

  const activeScale = showActiveHighlight ? 1.35 : 1;

  return (
    <g>
      <SeriesMarkersDimWrapper
        enabled={fadeOnHover}
        inactiveBlur={inactiveBlur}
        inactiveOpacity={inactiveOpacity}
        seriesIndex={seriesIndex}
      >
        {baseMarkers}
      </SeriesMarkersDimWrapper>
      <SeriesMarkersActiveHighlight
        activeScale={activeScale}
        dataKey={dataKey}
        enabled={fadeOnHover}
        markerStyle={markerStyle}
        points={points}
      />
    </g>
  );
}

SeriesMarkers.displayName = "SeriesMarkers";

interface SeriesMarkersDimWrapperProps {
  children: ReactNode;
  enabled: boolean;
  inactiveBlur: number;
  inactiveOpacity: number;
  seriesIndex: number;
}

interface SeriesMarkersActiveHighlightProps {
  activeScale: number;
  dataKey: string;
  enabled: boolean;
  markerStyle: MarkerStyle;
  points: PointAt[];
}

"use client";

import type { ChartMarker } from "./marker-group";

import { useCallback, useMemo } from "react";

import {
  chartCssVars,
  useChart,
  useChartHover,
} from "../chart-core/chart-context";
import { toDate } from "../chart-utils/chart-data";
import { hasMarkerAction, MarkerGroup } from "./marker-group";

export interface ChartMarkersProps {
  /** Whether to animate markers on entrance. @default true */
  animate?: boolean;
  /** Array of markers to display */
  items: ChartMarker[];
  /** Whether to show vertical guide lines. @default true */
  showLines?: boolean;
  /** Size of each marker circle. @default 28 */
  size?: number;
}

export interface MarkerTooltipContentProps {
  /**
   * Markers to list — typically the result of `useActiveMarkers` (shows up to two, then "+N more")
   */
  markers: ChartMarker[];
}

const MAX_TOOLTIP_MARKERS = 2;

export function MarkerTooltipContent({ markers }: MarkerTooltipContentProps) {
  if (markers.length === 0) {
    return null;
  }

  const visibleMarkers = markers.slice(0, MAX_TOOLTIP_MARKERS);
  const hiddenCount = markers.length - MAX_TOOLTIP_MARKERS;

  return (
    <div className="mt-2 space-y-2 border-t pt-2">
      {visibleMarkers.map((marker) => {
        const isClickable = hasMarkerAction(marker);

        const markerStyle: React.CSSProperties &
          Record<`--${string}`, string | number> = {
          "--chart-background-color":
            marker.color ?? chartCssVars.markerBackground,
          "--chart-border-color": chartCssVars.markerBorder,
          "--chart-color": chartCssVars.markerForeground,
        };

        return (
          <div className="flex items-start gap-2" key={marker.title}>
            <div
              className="flex size-5 shrink-0 items-center justify-center rounded-full border border-(--chart-border-color) bg-(--chart-background-color)"
              style={markerStyle}
            >
              <span className="text-xs text-(--chart-color)">
                {marker.icon}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              {marker.content ?? (
                <>
                  <div className="flex items-center gap-1.5 truncate text-sm font-medium text-foreground">
                    {marker.title}
                    {isClickable && (
                      // oxlint-disable-next-line outtrue/no-raw-values, shadcn/no-arbitrary-values -- chart labels are smaller than the type scale
                      <span className="text-[10px] text-foreground-muted">
                        ↗
                      </span>
                    )}
                  </div>
                  {marker.description !== undefined &&
                    marker.description !== "" && (
                      <div className="truncate text-xs text-foreground-muted">
                        {marker.description}
                      </div>
                    )}
                </>
              )}
            </div>
          </div>
        );
      })}
      {hiddenCount > 0 && (
        <div className="ps-7 text-xs text-foreground-muted">
          +{hiddenCount} more…
        </div>
      )}
    </div>
  );
}

/**
 * Date markers drawn above the plot. Markers sit 8px above the plot top and
 * the count badge reaches ~33px above it (at the default `size`), so keep
 * `margin.top` ≥ 36 if the chart's container clips its overflow. Chart SVGs
 * are `overflow: visible` and markers render outside the series reveal clip.
 */
export function ChartMarkers({
  items,
  size = 28,
  showLines = true,
  animate = true,
}: ChartMarkersProps) {
  const {
    xScale,
    innerHeight,
    margin,
    containerRef,
    tooltipData,
    setTooltipData,
    animationDuration,
  } = useChart();

  const handleMarkerHover = useCallback(
    (markers: ChartMarker[] | null) => {
      if (markers) {
        setTooltipData(null);
      }
    },
    [setTooltipData]
  );

  const markersByDate = useMemo(() => {
    const grouped = new Map<string, ChartMarker[]>();

    for (const marker of items) {
      const dateKey = marker.date.toDateString();
      const existing = grouped.get(dateKey) ?? [];
      grouped.set(dateKey, [...existing, marker]);
    }

    return grouped;
  }, [items]);

  const _activeMarkers = useMemo(() => {
    if (!tooltipData) {
      return [];
    }

    const { point } = tooltipData;

    const date = toDate(point.date);

    const dateKey = date.toDateString();

    return markersByDate.get(dateKey) ?? [];
  }, [tooltipData, markersByDate]);

  const markerY = -8;

  return (
    <>
      {[...markersByDate.entries()].map(
        ([dateKey, dateMarkers], groupIndex) => {
          const markerDate = dateMarkers[0]?.date;

          if (!markerDate) {
            return null;
          }

          const markerX = xScale(markerDate) ?? 0;

          const isActive = tooltipData
            ? (() => {
                const { point } = tooltipData;

                const date = toDate(point.date);

                return date.toDateString() === dateKey;
              })()
            : undefined;

          const markerDelay = animate
            ? animationDuration / 1000 + groupIndex * 0.1
            : 0;

          return (
            <MarkerGroup
              animate={animate}
              animationDelay={markerDelay}
              containerRef={containerRef}
              isActive={isActive}
              key={dateKey}
              lineHeight={innerHeight}
              marginLeft={margin.left}
              marginTop={margin.top}
              markers={dateMarkers}
              onHover={handleMarkerHover}
              showLine={showLines}
              size={size}
              x={markerX}
              y={markerY}
            />
          );
        }
      )}
    </>
  );
}

export function useActiveMarkers(items: ChartMarker[]) {
  const { tooltipData } = useChartHover();

  return useMemo(() => {
    if (!tooltipData) {
      return [];
    }

    const { point } = tooltipData;

    const date = toDate(point.date);

    const dateKey = date.toDateString();

    return items.filter((m) => m.date.toDateString() === dateKey);
  }, [tooltipData, items]);
}

ChartMarkers.displayName = "ChartMarkers";

ChartMarkers.__isChartMarkers = true;

MarkerTooltipContent.displayName = "MarkerTooltipContent";

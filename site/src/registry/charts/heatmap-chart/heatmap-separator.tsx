"use client";

import type { ReactElement, ReactNode } from "react";
import type { ChartChildProps } from "../chart-utils/chart-children";
import type { HeatmapColumn } from "./heatmap-context";
import type {
  HeatmapSeparatorGradient,
  HeatmapSeparatorGroupBy,
  HeatmapSeparatorParsedConfig,
  HeatmapSeparatorStrokeStyle,
} from "./heatmap-utils";

import { isValidElement, memo, useId, useMemo } from "react";
import { createPortal } from "react-dom";

import { cn } from "cn";

import { useChartPortalContainer } from "../chart-core/chart-context";
import {
  getChartChildName,
  hasComponentMarker,
  resolveChartChildElement,
  toChildList,
} from "../chart-utils/chart-children";
import { useHeatmap } from "./heatmap-context";
import {
  buildHeatmapSeparatorGradientStops,
  getHeatmapSeparatorLineY,
  getHeatmapSeparatorX,
  resolveHeatmapSeparatorLayout,
  resolveHeatmapSeparatorStrokeDasharray,
} from "./heatmap-utils";

/** Marker for reliably identifying {@link HeatmapSeparator} in chart child trees. */
export const HEATMAP_SEPARATOR_MARKER = "__isHeatmapSeparator" as const;

export interface HeatmapSeparatorProps {
  /** Additional class name for each separator group. */
  className?: string;
  /**
   * Insert a separator before every Nth column (e.g. 4 = divide every four weeks).
   * Used when `groupBy="every"`. When omitted, uses `columnSeparators` from
   * {@link HeatmapChart} or a sibling {@link HeatmapSeparator} parsed for layout.
   */
  every?: number;
  /**
   * Vertical stroke gradient aligned to each line's span.
   * Use matching `from`/`via`/`to` colors with fading opacities to soften the
   * top and bottom (e.g. `{ fromOpacity: 0, viaOpacity: 1, toOpacity: 0 }`).
   */
  gradient?: HeatmapSeparatorGradient;
  /**
   * Group columns by fixed interval (`every`) or calendar quarter (`quarter`).
   * @default "every"
   */
  groupBy?: "every" | "quarter";
  /** Additional class name for quarter labels */
  labelClassName?: string;
  /** Format quarter group labels. @default Q{n} */
  labelFormat?: (quarter: number, startDate: Date) => string;
  /**
   * Distance below the separator line top to place quarter labels.
   * `0` aligns labels with the line top.
   * @default 0
   */
  labelOffset?: number;
  /** Half-width of the line band in pixels (line is centered). @default 0 */
  paddingX?: number;
  /** Inset from the bottom of the plot in pixels. @default 0 */
  paddingY?: number;
  /** Draw Q1–Q4 labels at the start of each quarter group. @default false */
  showLabels?: boolean;
  /**
   * Extra horizontal gap between column groups in pixels (shifts cells apart).
   * Parsed from this component by {@link HeatmapChart} for layout.
   * @default 0
   */
  spacing?: number;
  /**
   * Distance from the chart container top to the line start, in pixels.
   * Use to align with {@link HeatmapXAxis} labels (e.g. `14`). The line always
   * extends to the plot bottom. Defaults to the plot top (`margin.top`).
   */
  startOffset?: number;
  /** Line stroke color when `gradient` is omitted. @default color-mix(in oklab, var(--color-foreground) 10%, transparent) */
  stroke?: string;
  /** Dash pattern when `strokeStyle="dashed"`. @default "4,4" */
  strokeDasharray?: string;
  /** Multiplier applied to solid strokes or gradient stop opacities. @default 1 */
  strokeOpacity?: number;
  /** Solid or dashed separator line. @default "solid" */
  strokeStyle?: HeatmapSeparatorStrokeStyle;
  /** Line stroke width in pixels. @default 1 */
  strokeWidth?: number;
}

const formatQuarter = (quarter: number) => `Q${quarter}`;

export const HeatmapSeparator = memo(
  ({
    className,
    paddingX = 0,
    paddingY = 0,
    startOffset,
    labelOffset = 0,
    showLabels = false,
    labelFormat = formatQuarter,
    labelClassName,
    strokeStyle = "solid",
    strokeDasharray,
    stroke = "color-mix(in oklab, var(--color-foreground) 10%, transparent)",
    gradient,
    strokeWidth = 1,
    strokeOpacity = 1,
  }: HeatmapSeparatorProps) => {
    const { gap, innerHeight, margin, separatorLayout, xScale, containerRef } =
      useHeatmap();

    const reactId = useId().replaceAll(":", "");
    const gradientId = `heatmap-separator-gradient-${reactId}`;

    const container = useChartPortalContainer(containerRef);

    const separators = useMemo(() => {
      if (!separatorLayout) {
        return [];
      }

      return separatorLayout.atColumns.map((columnIndex) => ({
        columnIndex,
        x: getHeatmapSeparatorX(columnIndex, gap, separatorLayout, xScale),
      }));
    }, [gap, separatorLayout, xScale]);

    const labels = useMemo(() => {
      if (!showLabels || separatorLayout === null) {
        return [];
      }

      return separatorLayout.groups.map((group) => ({
        key: `${group.year}-Q${group.quarter}-${group.startColumnIndex}`,
        label: labelFormat(group.quarter, group.startDate),
        x: margin.left + xScale(group.startColumnIndex),
      }));
    }, [labelFormat, margin.left, separatorLayout, showLabels, xScale]);

    if (!separatorLayout) {
      return null;
    }

    const { y1: lineY1, y2: lineY2 } = getHeatmapSeparatorLineY({
      innerHeight,
      marginTop: margin.top,
      paddingY,
      startOffset,
    });

    const separatorTop = startOffset ?? margin.top;
    const labelTop = separatorTop + labelOffset;
    const resolvedStroke = gradient ? `url(#${gradientId})` : stroke;

    const resolvedStrokeDasharray = resolveHeatmapSeparatorStrokeDasharray(
      strokeStyle,
      strokeDasharray
    );

    const gradientStops = gradient
      ? buildHeatmapSeparatorGradientStops(gradient, strokeOpacity)
      : null;

    const labelPortal =
      container && labels.length > 0
        ? createPortal(
            labels.map((tick) => {
              const positionStyle: React.CSSProperties &
                Record<`--${string}`, string | number> = {
                "--chart-left": `${tick.x}px`,
                "--chart-top": `${labelTop}px`,
              };

              return (
                <div
                  className="pointer-events-none absolute top-(--chart-top) left-(--chart-left) flex w-0 justify-start"
                  key={tick.key}
                  style={positionStyle}
                >
                  <span
                    className={cn(
                      "text-xs whitespace-nowrap text-foreground-muted",
                      labelClassName
                    )}
                  >
                    {tick.label}
                  </span>
                </div>
              );
            }),
            container
          )
        : null;

    if (separators.length === 0) {
      return labelPortal;
    }

    return (
      <>
        {gradientStops ? (
          <defs>
            <linearGradient
              gradientUnits="userSpaceOnUse"
              id={gradientId}
              x1={0}
              x2={0}
              y1={lineY1}
              y2={lineY2}
            >
              {gradientStops.map((stop) => (
                <stop
                  key={stop.offset}
                  offset={stop.offset}
                  stopColor={stop.color}
                  stopOpacity={stop.opacity}
                />
              ))}
            </linearGradient>
          </defs>
        ) : null}
        <g>
          {separators.map((separator) => (
            <g
              className={cn(className)}
              key={separator.columnIndex}
              transform={`translate(${separator.x}, 0)`}
            >
              {paddingX > 0 ? (
                <rect
                  fill="transparent"
                  height={lineY2 - lineY1}
                  width={paddingX * 2}
                  x={-paddingX}
                  y={lineY1}
                />
              ) : null}
              <line
                stroke={resolvedStroke}
                strokeDasharray={resolvedStrokeDasharray}
                strokeOpacity={gradient ? undefined : strokeOpacity}
                strokeWidth={strokeWidth}
                x1={0}
                x2={0}
                y1={lineY1}
                y2={lineY2}
              />
            </g>
          ))}
        </g>
        {labelPortal}
      </>
    );
  }
);

Object.assign(HeatmapSeparator, { [HEATMAP_SEPARATOR_MARKER]: true });

HeatmapSeparator.displayName = "HeatmapSeparator";

function isHeatmapSeparatorElement(
  child: ReactElement<HeatmapSeparatorConfigProps>
) {
  const resolved = resolveChartChildElement(child);

  return (
    resolved.type === HeatmapSeparator ||
    hasComponentMarker(resolved.type, HEATMAP_SEPARATOR_MARKER) ||
    getChartChildName(resolved) === "HeatmapSeparator"
  );
}

interface HeatmapSeparatorConfigProps extends ChartChildProps {
  every?: number;
  groupBy?: HeatmapSeparatorGroupBy;
  spacing?: number;
}

function readHeatmapSeparatorConfig(
  child: ReactElement<HeatmapSeparatorConfigProps>
) {
  const { props } = resolveChartChildElement(child);

  const groupBy = props.groupBy ?? "every";

  if (groupBy === "quarter") {
    return {
      groupBy: "quarter",
      spacing: props.spacing ?? 0,
    } satisfies HeatmapSeparatorParsedConfig | null;
  }

  if (props.every === undefined || props.every <= 0) {
    return null;
  }

  return {
    every: props.every,
    groupBy: "every",
    spacing: props.spacing ?? 0,
  } satisfies HeatmapSeparatorParsedConfig | null;
}

function normalizeHeatmapSeparatorConfig(
  config?: HeatmapSeparatorParsedConfig | null
) {
  if (!config) {
    return null;
  }

  if (config.groupBy === "quarter") {
    return {
      groupBy: "quarter",
      spacing: config.spacing ?? 0,
    } satisfies HeatmapSeparatorParsedConfig | null;
  }

  if (config.every === undefined || config.every === 0 || config.every <= 0) {
    return null;
  }

  return {
    every: config.every,
    groupBy: "every",
    spacing: config.spacing ?? 0,
  } satisfies HeatmapSeparatorParsedConfig | null;
}

function resolveHeatmapSeparatorConfig(
  children: ReactNode,
  chartSeparators?: HeatmapSeparatorParsedConfig | null
) {
  let config: HeatmapSeparatorParsedConfig | null = null;

  const visit = (node: ReactNode) => {
    if (config) {
      return;
    }

    for (const child of toChildList(node)) {
      if (config || !isValidElement<HeatmapSeparatorConfigProps>(child)) {
        continue;
      }

      if (isHeatmapSeparatorElement(child)) {
        config = readHeatmapSeparatorConfig(child);

        continue;
      }

      visit(child.props.children);
    }
  };

  visit(children);

  return config ?? normalizeHeatmapSeparatorConfig(chartSeparators);
}

/** Merges chart prop and child-derived config, then resolves column indices from data. */
export function resolveHeatmapSeparatorConfigWithData(
  children: ReactNode,
  columns: HeatmapColumn[],
  chartSeparators?: HeatmapSeparatorParsedConfig | null
) {
  const config = resolveHeatmapSeparatorConfig(children, chartSeparators);

  return resolveHeatmapSeparatorLayout(config, columns);
}

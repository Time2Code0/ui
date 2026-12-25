"use client";

import type { ReactNode } from "react";
import type { LineConfig } from "../chart-core/chart-context";
import type { TimeSeriesChartProps } from "../time-series-chart/time-series-chart";
import type { AreaProps } from "./area";

import { isValidElement, useId, useLayoutEffect, useMemo, useRef } from "react";

import { chartCssVars, useChartStable } from "../chart-core/chart-context";
import { getChartChildName, toChildList } from "../chart-utils/chart-children";
import { readNumber } from "../chart-utils/chart-data";
import {
  fadeGradientStops,
  resolveFadeSides,
  viewportFadeGradientAttrs,
} from "../chart-utils/fade-edges";
import { valueLabelFmt } from "../chart-utils/formatters";
import { isNumber, isString } from "../chart-utils/type-guards";
import { TimeSeriesChart } from "../time-series-chart/time-series-chart";
import { Area } from "./area";
import { PatternArea } from "./pattern-area";

export type AreaChartProps = TimeSeriesChartProps;

function extractAreaConfigs(children: ReactNode) {
  const configs: (LineConfig & AreaProps)[] = [];

  for (const child of toChildList(children)) {
    if (!isValidElement<Partial<AreaProps>>(child)) {
      continue;
    }

    const componentName = getChartChildName(child);
    const { props } = child;

    const isPatternArea =
      componentName === "PatternArea" || child.type === PatternArea;

    const isSeriesOverlay =
      componentName === "TrendLine" ||
      componentName === "LineSeriesTerminalMarker";

    const isAreaComponent =
      componentName === "Area" ||
      child.type === Area ||
      (isString(props.dataKey) && !isPatternArea && !isSeriesOverlay);

    if (
      isAreaComponent &&
      props.dataKey !== undefined &&
      props.dataKey !== ""
    ) {
      configs.push({
        ...props,
        dataKey: props.dataKey,
        stroke: props.stroke ?? props.fill ?? "var(--color-chart-1)",
        strokeWidth: props.strokeWidth ?? 2,
        yAxisId: props.yAxisId,
      });
    }
  }

  return configs;
}

function layoutAreaValueLabels(
  boxes: AreaLabelBox[],
  width: number,
  height: number
) {
  const placed: (AreaLabelBox & { source: number })[] = [];
  const padding = 4;
  const gap = 6;

  const visible = boxes.flatMap((box, source) => {
    const fits =
      [box.index, box.x, box.y, box.width, box.height].every(Number.isFinite) &&
      box.x >= 0 &&
      box.x <= width &&
      box.y >= 0 &&
      box.y <= height &&
      box.width > 0 &&
      box.height > 0 &&
      box.width + padding * 2 <= width &&
      box.height + padding * 2 <= height;

    return fits ? [{ ...box, source }] : [];
  });

  const first = Math.min(...visible.map((box) => box.index));
  const last = Math.max(...visible.map((box) => box.index));
  const edge = (index: number) => (index === first || index === last ? 0 : 1);
  visible.sort(
    (a, b) => edge(a.index) - edge(b.index) || a.x - b.x || a.y - b.y
  );

  for (const box of visible) {
    const x = Math.max(
      padding + box.width / 2,
      Math.min(width - padding - box.width / 2, box.x)
    );

    const offset = box.height / 2 + gap;

    for (const y of [box.y - offset, box.y + offset]) {
      if (
        y - box.height / 2 < padding ||
        y + box.height / 2 > height - padding
      ) {
        continue;
      }

      const collision = placed.some(
        (other) =>
          Math.abs(x - other.x) < (box.width + other.width) / 2 + gap &&
          Math.abs(y - other.y) < (box.height + other.height) / 2 + gap
      );

      if (collision) {
        continue;
      }

      placed.push({ ...box, x, y });
      break;
    }
  }

  return placed;
}

function resolveAreaValueLabelCount(
  length: number,
  width: number,
  min = 2,
  max?: number
) {
  const minimum = Number.isFinite(min) ? Math.max(0, Math.floor(min)) : 2;

  const maximum =
    max !== undefined && Number.isFinite(max)
      ? Math.max(0, Math.floor(max))
      : length;

  return Math.min(
    length,
    maximum,
    Math.max(minimum, Math.floor(Math.max(0, width) / 48))
  );
}

function resolveSharedAreaValueLabelCount(counts: number[]) {
  const enabledCounts = counts.filter((count) => count > 0);

  return enabledCounts.length ? Math.min(...enabledCounts) : 0;
}

function evenlySpacedLabelIndices(length: number, count: number) {
  const visibleCount = Math.min(Math.max(0, Math.floor(count)), length);

  if (visibleCount === 0) {
    return [];
  }

  if (visibleCount === 1) {
    return [0];
  }

  const lastIndex = length - 1;

  return Array.from({ length: visibleCount }, (_, index) =>
    Math.round((index * lastIndex) / (visibleCount - 1))
  );
}

function AreaValueLabels({ series }: { series: AreaProps[] }) {
  const {
    data,
    xScale,
    xAccessor,
    yScale,
    yScales,
    innerWidth,
    innerHeight,
    chartPhase,
  } = useChartStable();

  const layerRef = useRef<SVGGElement>(null);
  const id = useId();

  const labels = useMemo(() => {
    if (!["revealing", "ready", "exitingReady"].includes(chartPhase)) {
      return [];
    }

    const visible = data
      .map((datum, index) => ({ datum, index, x: xScale(xAccessor(datum)) }))
      .filter(({ x }) => Number.isFinite(x) && x >= 0 && x <= innerWidth);

    const visibleSeries = series
      .map((area, seriesIndex) => ({
        area,
        points: visible.filter(
          ({ datum }) =>
            isNumber(datum[area.dataKey]) &&
            Number.isFinite(datum[area.dataKey])
        ),
        seriesIndex,
      }))
      .filter(({ area }) => area.showValue === true);

    const counts = visibleSeries.map(({ area, points }) =>
      resolveAreaValueLabelCount(
        points.length,
        innerWidth,
        area.valueLabelMinCount,
        area.valueLabelMaxCount
      )
    );

    const sharedCount = resolveSharedAreaValueLabelCount(counts);

    return visibleSeries.flatMap(({ area, seriesIndex, points }, i) => {
      const count = Math.min(sharedCount, counts[i] ?? 0);

      if (count === 0) {
        return [];
      }

      const indices = evenlySpacedLabelIndices(points.length, count);

      return indices.flatMap((position) => {
        const point = position === undefined ? undefined : points[position];

        if (!point) {
          return [];
        }

        const { datum, index, x } = point;
        const value = readNumber(datum, area.dataKey) ?? 0;
        const scale = yScales[String(area.yAxisId ?? "left")] ?? yScale;
        const y = scale(value);

        if (!Number.isFinite(y)) {
          return [];
        }

        return [
          {
            index,
            seriesIndex,
            text: area.valueLabelFormatter?.(value) ?? valueLabelFmt(value),
            x,
            y,
          },
        ];
      });
    });
  }, [
    data,
    series,
    xScale,
    xAccessor,
    yScale,
    yScales,
    innerWidth,
    chartPhase,
  ]);

  useLayoutEffect(() => {
    const layer = layerRef.current;

    let active = true;

    const arrange = () => {
      if (!(active && layer)) {
        return;
      }

      const elements = [...layer.querySelectorAll("text")];

      const boxes = labels.map((label, index) => {
        const bounds = elements[index]?.getBBox();

        return {
          ...label,
          height: bounds?.height ?? 0,
          width: bounds?.width ?? 0,
        };
      });

      for (const element of elements) {
        element.style.visibility = "hidden";
      }

      for (const box of layoutAreaValueLabels(boxes, innerWidth, innerHeight)) {
        const element = elements[box.source];

        if (!element) {
          continue;
        }

        const bounds = element.getBBox();
        element.setAttribute(
          "transform",
          `translate(${box.x - bounds.x - bounds.width / 2}, ${box.y - bounds.y - bounds.height / 2})`
        );
        element.style.visibility = "visible";
      }
    };

    arrange();
    void document.fonts.ready.then(arrange);
    document.fonts.addEventListener("loadingdone", arrange);

    return () => {
      active = false;
      document.fonts.removeEventListener("loadingdone", arrange);
    };
  }, [labels, innerWidth, innerHeight]);

  if (!series.some((area) => area.showValue === true)) {
    return null;
  }

  return (
    <g pointerEvents="none" ref={layerRef}>
      <defs>
        {series.map(
          (area, index) =>
            area.fadeValueLabels === true && (
              <g key={area.dataKey}>
                <linearGradient
                  id={`${id}-${index}`}
                  {...viewportFadeGradientAttrs(innerWidth)}
                >
                  {fadeGradientStops(
                    resolveFadeSides(area.fadeEdges ?? false)
                  ).map((stop) => (
                    <stop
                      key={stop.offset}
                      offset={stop.offset}
                      stopColor="var(--color-white)"
                      stopOpacity={stop.opacity}
                    />
                  ))}
                </linearGradient>
                <mask
                  height={innerHeight}
                  id={`${id}-${index}-mask`}
                  maskUnits="userSpaceOnUse"
                  width={innerWidth}
                  x={0}
                  y={0}
                >
                  <rect
                    fill={`url(#${id}-${index})`}
                    height={innerHeight}
                    width={innerWidth}
                  />
                </mask>
              </g>
            )
        )}
      </defs>
      {labels.map((label) => {
        const area = series[label.seriesIndex];

        if (!area) {
          return null;
        }

        return (
          <g
            key={`${label.seriesIndex}-${label.index}`}
            mask={
              area.fadeValueLabels === true
                ? `url(#${id}-${label.seriesIndex}-mask)`
                : undefined
            }
          >
            <text
              // oxlint-disable-next-line outtrue/no-raw-values, shadcn/no-arbitrary-values -- chart labels are smaller than the type scale
              className="invisible text-[10px] font-medium"
              fill={
                area.valueLabelColor ??
                area.stroke ??
                (area.fill?.startsWith("url(") === true
                  ? undefined
                  : area.fill) ??
                chartCssVars.linePrimary
              }
              paintOrder="stroke"
              stroke="var(--color-background)"
              strokeWidth={3}
              x={0}
              y={0}
            >
              {label.text}
            </text>
          </g>
        );
      })}
    </g>
  );
}

export function AreaChart(props: AreaChartProps) {
  const lines = useMemo(
    () => extractAreaConfigs(props.children),
    [props.children]
  );

  return (
    <TimeSeriesChart {...props} clipPathId="chart-area-grow-clip" lines={lines}>
      {props.children}
      <AreaValueLabels series={lines} />
    </TimeSeriesChart>
  );
}

interface AreaLabelBox {
  height: number;
  index: number;
  width: number;
  x: number;
  y: number;
}

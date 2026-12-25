import type { ChartDatum } from "../chart-utils/chart-data";
import type { LineConfig } from "./chart-context";
import type { ChartPhase } from "./chart-phase";

import { scaleLinear } from "d3-scale";

import { isNumber } from "../chart-utils/type-guards";
import { Y_DOMAIN_TWEEN_SKIP_THRESHOLD } from "./chart-phase";
import { groupLinesByYAxisId, normalizeYAxisId } from "./y-axis-scales";

export type YDomain = [number, number];

export interface NumericExtents {
  maxValue: number;
  minValue: number;
}

/** Min / max over every numeric `dataKeys` value. `{ 0, 100 }` when none are numeric. */
export function collectNumericExtents(data: ChartDatum[], dataKeys: string[]) {
  let minValue = Number.POSITIVE_INFINITY;
  let maxValue = Number.NEGATIVE_INFINITY;

  for (const d of data) {
    for (const key of dataKeys) {
      const value = d[key];

      if (isNumber(value)) {
        if (value < minValue) {
          minValue = value;
        }

        if (value > maxValue) {
          maxValue = value;
        }
      }
    }
  }

  if (minValue === Number.POSITIVE_INFINITY) {
    return { maxValue: 100, minValue: 0 };
  }

  return { maxValue, minValue };
}

/**
 * Line / area y-domain: zero-anchored while every value is >= 0, padded
 * min..max once any value is negative.
 */
export function resolveTimeSeriesYDomain(
  data: ChartDatum[],
  dataKeys: string[],
  yScaleDomainMax: number | undefined
) {
  if (yScaleDomainMax !== undefined && yScaleDomainMax > 0) {
    return [0, yScaleDomainMax * 1.1] satisfies YDomain;
  }

  const { minValue, maxValue } = collectNumericExtents(data, dataKeys);

  if (minValue >= 0) {
    const top = maxValue <= 0 ? 100 : maxValue * 1.1;

    return [0, top] satisfies YDomain;
  }

  const padding = (maxValue - minValue) * 0.05 || 1;

  return [minValue - padding, maxValue + padding] satisfies YDomain;
}

/**
 * Value extents for bar series. Stacked bars use the running totals (always
 * including the zero baseline) so the domain reaches every segment end;
 * grouped bars use the individual values.
 */
export function collectBarValueExtents(
  data: ChartDatum[],
  dataKeys: string[],
  stacked: boolean
) {
  if (!stacked) {
    return collectNumericExtents(data, dataKeys);
  }

  let minValue = 0;
  let maxValue = 0;

  for (const d of data) {
    let sum = 0;

    for (const key of dataKeys) {
      const value = d[key];

      if (isNumber(value)) {
        sum += value;
        minValue = Math.min(minValue, sum);
        maxValue = Math.max(maxValue, sum);
      }
    }
  }

  return { maxValue, minValue };
}

/**
 * Bar value-axis domain. Bars grow from zero, so the domain always includes
 * 0: `[0, max * 1.1]` while every value is >= 0 (falls back to `[0, 110]`
 * when there is no positive value), and a padded min..max stretched to
 * include zero once any value is negative.
 */
export function resolveBarValueDomain({ minValue, maxValue }: NumericExtents) {
  if (minValue >= 0) {
    return [0, (maxValue > 0 ? maxValue : 100) * 1.1] satisfies YDomain;
  }

  const padding = (maxValue - minValue) * 0.05 || 1;

  return [
    Math.min(0, minValue - padding),
    Math.max(0, maxValue + padding),
  ] satisfies YDomain;
}

/** Apply d3 `nice()` to raw domain endpoints for stable grid ticks. */
export function niceYDomain(domain: YDomain) {
  const scale = scaleLinear().domain(domain).nice().range([0, 1]);
  const niceDomain = scale.domain();

  return [
    niceDomain[0] ?? domain[0],
    niceDomain[1] ?? domain[1],
  ] satisfies YDomain;
}

/**
 * Skip Y tween when both endpoints move less than the threshold relative to span.
 * When in doubt callers should tween — beauty wins over micro-optimization.
 */
export function shouldTweenYDomain(from: YDomain, to: YDomain) {
  const span = Math.max(
    Math.abs(to[1] - to[0]),
    Math.abs(from[1] - from[0]),
    1
  );

  const deltaMin = Math.abs(to[0] - from[0]) / span;
  const deltaMax = Math.abs(to[1] - from[1]) / span;

  return (
    deltaMin >= Y_DOMAIN_TWEEN_SKIP_THRESHOLD ||
    deltaMax >= Y_DOMAIN_TWEEN_SKIP_THRESHOLD
  );
}

/** Phases where the chart shows loading chrome (shimmer, pulse, label). */
export function isLoadingChromePhase(phase: ChartPhase) {
  return phase === "loading" || phase === "revealingLoading";
}

/** Phases where grid lines use loading stroke styling (muted / dashed chrome). */
export function isLoadingGridChromePhase(phase: ChartPhase) {
  return (
    phase === "loading" || phase === "exiting" || phase === "gridTweenLoading"
  );
}

/** Phases where Y-domain tween runs after the series has exited. */
export function isYDomainTweenPhase(phase: ChartPhase) {
  return phase === "gridTweenLoading" || phase === "gridTweenReady";
}

/** Phases where {@link ReferenceArea} bands are shown (fade in/out on transitions). */
export function isReferenceAreaVisiblePhase(phase: ChartPhase) {
  return (
    phase === "ready" || phase === "revealing" || phase === "gridTweenReady"
  );
}

export function resolveAnimatedYDestinationDomains(
  chartPhase: ChartPhase,
  skeletonByAxis: Record<string, YDomain>,
  targetByAxis: Record<string, YDomain>
) {
  const showsSkeleton =
    chartPhase === "loading" ||
    chartPhase === "exiting" ||
    chartPhase === "gridTweenLoading";

  return showsSkeleton ? skeletonByAxis : targetByAxis;
}

export function computeYDomainsByAxis({
  lines,
  resolveDomain,
  extraKeysByAxis,
}: {
  lines: LineConfig[];
  resolveDomain: (dataKeys: string[]) => YDomain;
  /**
   * Additional value keys per axis that extend the domain without being
   * series (e.g. `<Band>` upper/lower keys). Axes with only extra keys still
   * get a domain.
   */
  extraKeysByAxis?: Record<string, string[]>;
}) {
  const keysByAxis = new Map<string, string[]>();

  for (const [axisId, axisLines] of groupLinesByYAxisId(lines)) {
    keysByAxis.set(
      normalizeYAxisId(axisId),
      axisLines.map((line) => line.dataKey)
    );
  }

  for (const [axisId, extraKeys] of Object.entries(extraKeysByAxis ?? {})) {
    const id = normalizeYAxisId(axisId);
    const keys = keysByAxis.get(id) ?? [];
    keysByAxis.set(id, [
      ...keys,
      ...extraKeys.filter((key) => !keys.includes(key)),
    ]);
  }

  const domains: Record<string, YDomain> = {};

  for (const [axisId, dataKeys] of keysByAxis) {
    domains[axisId] = niceYDomain(resolveDomain(dataKeys));
  }

  domains.left ??= niceYDomain([0, 100]);

  return domains;
}

export function domainsEqual(
  left: Record<string, YDomain>,
  right: Record<string, YDomain>
) {
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);

  if (leftKeys.length !== rightKeys.length) {
    return false;
  }

  for (const axisId of leftKeys) {
    const from = left[axisId];
    const to = right[axisId];

    if (!(from && to) || from[0] !== to[0] || from[1] !== to[1]) {
      return false;
    }
  }

  return true;
}

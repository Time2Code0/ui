import type { ChartDatum } from "./chart-data";

import { isNumber } from "./type-guards";

export const shortDateFmt = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
});

export const weekdayDateFmt = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  weekday: "short",
});

export const hmsTimeFmt = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  hour12: false,
  minute: "2-digit",
  second: "2-digit",
});

const intFormat = new Intl.NumberFormat("en-US");

export const intFmt = (value: number) => intFormat.format(value);

const valueLabelFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

export const valueLabelFmt = (value: number) => valueLabelFormat.format(value);

function isFiniteNumber(value: unknown): value is number {
  return isNumber(value) && Number.isFinite(value);
}

/**
 * Tooltip value for a `<Band>` row: `"low – high"` (ordered), the value itself
 * when both edges read the same key, or `null` when either edge is missing
 * (e.g. Bollinger warm-up rows).
 */
export function formatBandRange(
  point: ChartDatum,
  upperKey: string,
  lowerKey: string,
  format: (value: number) => string = intFmt
) {
  const upper = point[upperKey];
  const lower = point[lowerKey];

  if (!(isFiniteNumber(upper) && isFiniteNumber(lower))) {
    return null;
  }

  if (upperKey === lowerKey) {
    return upper;
  }

  return `${format(Math.min(lower, upper))} – ${format(Math.max(lower, upper))}`;
}

import { isNumber, isString } from "./type-guards";

/** A field of a data row. Charts read numbers, dates and strings; tooltips receive every field. */
export type ChartValue =
  | Date
  | bigint
  | boolean
  | number
  | string
  | readonly ChartValue[]
  | { readonly [key: string]: ChartValue }
  | null
  | undefined;

/** A data row as charts, accessors and tooltips see it. */
export interface ChartDatum {
  [key: string]: ChartValue;
}

function isChartData(data: readonly object[]): data is ChartDatum[] {
  return Array.isArray(data);
}

// SAFETY: every reader checks a field before it uses the value, so rows of any object type can be read as `ChartDatum`.
/** Accept rows of any object type (interfaces included) as chart data. */
export function toChartData(data: readonly object[]) {
  return isChartData(data) ? data : [];
}

/** The number in a field, or `undefined` when the field holds something else. */
export function readNumber(datum: ChartDatum | undefined, key: string) {
  const value = datum?.[key];

  return isNumber(value) ? value : undefined;
}

/** A field as a date. Values that aren't a date, timestamp or date string give an invalid date. */
export function toDate(value: ChartValue) {
  if (value instanceof Date) {
    return value;
  }

  return new Date(isNumber(value) || isString(value) ? value : Number.NaN);
}

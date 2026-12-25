import type { ChartDatum } from "../chart-utils/chart-data";

import { isNumber } from "../chart-utils/type-guards";

export function decimateTimeSeries<T extends ChartDatum>(
  data: T[],
  maxPoints: number,
  valueKeys: string[] = []
) {
  const len = data.length;

  if (maxPoints >= len || maxPoints < 3) {
    return data;
  }

  const getY = (index: number) => {
    const point = data[index];

    if (!point) {
      return index;
    }

    if (valueKeys.length === 0) {
      for (const val of Object.values(point)) {
        if (isNumber(val)) {
          return val;
        }
      }

      return index;
    }

    let sum = 0;
    let count = 0;

    for (const key of valueKeys) {
      const val = point[key];

      if (isNumber(val)) {
        sum += val;
        count += 1;
      }
    }

    return count > 0 ? sum / count : index;
  };

  const sampled = data.slice(0, 1);
  const bucketSize = (len - 2) / (maxPoints - 2);
  let previousIndex = 0;

  for (let i = 0; i < maxPoints - 2; i += 1) {
    const rangeStart = Math.floor((i + 1) * bucketSize) + 1;
    const rangeEnd = Math.min(Math.floor((i + 2) * bucketSize) + 1, len - 1);

    const nextRangeStart = Math.floor((i + 2) * bucketSize) + 1;
    const nextRangeEnd = Math.min(Math.floor((i + 3) * bucketSize) + 1, len);
    const nextCount = Math.max(0, nextRangeEnd - nextRangeStart);

    let avgX = len - 1;
    let avgY = getY(len - 1);

    if (nextCount > 0) {
      avgX = 0;
      avgY = 0;

      for (let j = nextRangeStart; j < nextRangeEnd; j += 1) {
        avgX += j;
        avgY += getY(j);
      }

      avgX /= nextCount;
      avgY /= nextCount;
    }

    const ax = previousIndex;
    const ay = getY(previousIndex);

    let maxArea = -1;
    let maxIndex = rangeStart;

    for (let j = rangeStart; j < rangeEnd; j += 1) {
      const area =
        Math.abs((ax - avgX) * (getY(j) - ay) - (ax - j) * (avgY - ay)) * 0.5;

      if (area > maxArea) {
        maxArea = area;
        maxIndex = j;
      }
    }

    sampled.push(...data.slice(maxIndex, maxIndex + 1));
    previousIndex = maxIndex;
  }

  return [...sampled, ...data.slice(-1)];
}

/** ~1.5 points per pixel — enough for crisp curves without over-drawing. */
export function maxRenderPointsForWidth(innerWidth: number) {
  return Math.max(64, Math.ceil(innerWidth * 1.5));
}

/** Bucket OHLC rows into fewer candles while preserving high/low extremes. */
export function decimateOhlcData<T extends ChartDatum>(
  data: T[],
  maxPoints: number
) {
  const len = data.length;

  if (maxPoints >= len || maxPoints < 2) {
    return data;
  }

  const bucketSize = len / maxPoints;
  const sampled: T[] = [];

  for (let i = 0; i < maxPoints; i += 1) {
    const start = Math.floor(i * bucketSize);
    const end = Math.min(len, Math.floor((i + 1) * bucketSize));

    const bucket = data.slice(start, end);
    const first = bucket.at(0);
    const last = bucket.at(-1);

    if (!(first && last)) {
      continue;
    }

    let high = Number.NEGATIVE_INFINITY;
    let low = Number.POSITIVE_INFINITY;

    for (const row of bucket) {
      const rowHigh = row.high;
      const rowLow = row.low;

      if (isNumber(rowHigh) && rowHigh > high) {
        high = rowHigh;
      }

      if (isNumber(rowLow) && rowLow < low) {
        low = rowLow;
      }
    }

    sampled.push({
      ...last,
      close: last.close,
      high: Number.isFinite(high) ? high : last.high,
      low: Number.isFinite(low) ? low : last.low,
      open: first.open,
    });
  }

  return sampled;
}

export function filterDataByXDomain(
  data: ChartDatum[],
  xDomain: [Date, Date],
  xAccessor: (d: ChartDatum) => Date
) {
  const start = xDomain[0].getTime();
  const end = xDomain[1].getTime();
  const minTime = Math.min(start, end);
  const maxTime = Math.max(start, end);

  return data.filter((d) => {
    const time = xAccessor(d).getTime();

    return time >= minTime && time <= maxTime;
  });
}

function resolveDataXExtent(
  data: ChartDatum[],
  xAccessor: (d: ChartDatum) => Date
) {
  if (data.length === 0) {
    return null;
  }

  let minTime = Number.POSITIVE_INFINITY;
  let maxTime = Number.NEGATIVE_INFINITY;

  for (const point of data) {
    const time = xAccessor(point).getTime();

    if (time < minTime) {
      minTime = time;
    }

    if (time > maxTime) {
      maxTime = time;
    }
  }

  if (minTime === Number.POSITIVE_INFINITY) {
    return null;
  }

  return [new Date(minTime), new Date(maxTime)] satisfies [Date, Date];
}

/** Brush track extent — optionally extends past the last data row (e.g. projections). */
export function resolveBrushTrackXExtent(
  data: ChartDatum[],
  xAccessor: (d: ChartDatum) => Date,
  xExtentMax?: Date
) {
  const extent = resolveDataXExtent(data, xAccessor);

  if (!extent) {
    return null;
  }

  if (!xExtentMax || xExtentMax.getTime() <= extent[1].getTime()) {
    return extent;
  }

  return [extent[0], xExtentMax] satisfies [Date, Date];
}

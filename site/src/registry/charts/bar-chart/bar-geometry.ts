export interface BarBox {
  height: number;
  width: number;
  x: number;
  y: number;
}

/** One bar of a category band, either grouped with its siblings or stacked. */
export interface BarSlot {
  /** Start of the category band. */
  bandPos: number;
  /** Bar size across the category axis. */
  barWidth: number;
  groupGap: number;
  seriesCount: number;
  seriesIndex: number;
  stackGap: number;
  /** Total of the series below this one. Omit when the bar isn't on a stack. */
  stackOffset?: number;
  stacked: boolean;
  value: number;
  valueScale: (value: number) => number | undefined;
}

function crossAxisStart(slot: BarSlot) {
  if (slot.stacked) {
    return slot.bandPos;
  }

  const gap = slot.seriesCount > 1 ? slot.groupGap : 0;

  return slot.bandPos + slot.seriesIndex * (slot.barWidth + gap);
}

function trimStackGap(length: number, slot: BarSlot) {
  const isLastSeries = slot.seriesIndex === slot.seriesCount - 1;

  return !isLastSeries && slot.stackGap > 0
    ? Math.max(0, length - slot.stackGap)
    : length;
}

export function horizontalBarBox(slot: BarSlot) {
  const { stackOffset, value, valueScale } = slot;
  const height = slot.barWidth;
  const y = crossAxisStart(slot);

  if (stackOffset === undefined) {
    const valuePos = valueScale(value) ?? 0;
    const zeroX = valueScale(0) ?? 0;

    return {
      height,
      width: Math.abs(valuePos - zeroX),
      x: Math.min(valuePos, zeroX),
      y,
    } satisfies BarBox;
  }

  const start = valueScale(stackOffset) ?? 0;
  const end = valueScale(stackOffset + value) ?? 0;

  return {
    height,
    width: trimStackGap(end - start, slot),
    x: start + slot.seriesIndex * slot.stackGap,
    y,
  } satisfies BarBox;
}

/** `isFloored` marks bars that were raised to `minBarHeight`. */
export function verticalBarBox(
  slot: BarSlot,
  plotHeight: number,
  minBarHeight: number
) {
  const { stackOffset, stacked, value, valueScale } = slot;
  const width = slot.barWidth;
  const x = crossAxisStart(slot);
  const zeroY = valueScale(0) ?? plotHeight;
  const valuePos = valueScale(value) ?? 0;
  const height = Math.abs(zeroY - valuePos);

  if (stackOffset !== undefined) {
    const base = valueScale(stackOffset) ?? plotHeight;

    return {
      box: {
        height: trimStackGap(height, slot),
        width,
        x,
        y: base - height - slot.seriesIndex * slot.stackGap,
      } satisfies BarBox,
      isFloored: false,
    };
  }

  const isFloored = !stacked && value >= 0 && height < minBarHeight;

  return {
    box: {
      height: isFloored ? minBarHeight : height,
      width,
      x,
      y: isFloored ? zeroY - minBarHeight : Math.min(valuePos, zeroY),
    } satisfies BarBox,
    isFloored,
  };
}

/** Seconds between two bars' enter animations, spread over 40% of the total. */
export function resolveBarStaggerDelay(
  animationDuration: number,
  barCount: number
) {
  const totalMs = animationDuration || 1100;

  return barCount > 1 ? (totalMs * 0.4) / 1000 / barCount : 0;
}

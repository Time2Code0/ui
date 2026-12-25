import type { LineConfig } from "../chart-core/chart-context";
import type { ChartDatum } from "../chart-utils/chart-data";

import { isNumber } from "../chart-utils/type-guards";
import { topSquareCenterY } from "./bar-squares";

interface BarHover {
  bandPos: number;
  bandWidth: number;
  datum: ChartDatum;
  lines: LineConfig[];
  scaleFor: (line: LineConfig) => (value: number) => number | undefined;
  stacked: boolean;
}

interface VerticalBarHover extends BarHover {
  plotHeight: number;
  squareSnap?: { squareGap: number; groupGap?: number; fit?: boolean };
  stackGap: number;
}

function groupedBarLayout(seriesCount: number, bandWidth: number) {
  const gap = seriesCount > 1 ? 4 : 0;

  const size =
    seriesCount > 0
      ? (bandWidth - gap * (seriesCount - 1)) / seriesCount
      : bandWidth;

  return { gap, size };
}

/** Tooltip anchor per series key for the hovered row of a horizontal bar chart. */
export function horizontalTooltipPositions({
  bandPos,
  bandWidth,
  datum,
  lines,
  scaleFor,
  stacked,
}: BarHover) {
  const xPositions: Record<string, number> = {};
  const yPositions: Record<string, number> = {};
  const { gap, size } = groupedBarLayout(lines.length, bandWidth);
  let cumulative = 0;

  for (const [index, line] of lines.entries()) {
    const value = datum[line.dataKey];

    if (!isNumber(value)) {
      continue;
    }

    cumulative += value;
    xPositions[line.dataKey] =
      scaleFor(line)(stacked ? cumulative : value) ?? 0;
    yPositions[line.dataKey] = stacked
      ? bandPos + bandWidth / 2
      : bandPos + index * (size + gap) + size / 2;
  }

  return { xPositions, yPositions };
}

function stackedTooltipPositions({
  datum,
  lines,
  scaleFor,
  stackGap,
}: VerticalBarHover) {
  const xPositions: Record<string, number> = {};
  const yPositions: Record<string, number> = {};
  let cumulative = 0;
  let barIndex = 0;

  for (const line of lines) {
    const value = datum[line.dataKey];

    if (!isNumber(value)) {
      continue;
    }

    cumulative += value;
    yPositions[line.dataKey] =
      (scaleFor(line)(cumulative) ?? 0) - barIndex * stackGap;
    barIndex += 1;
  }

  return { xPositions, yPositions };
}

/** Tooltip anchor per series key for the hovered column of a vertical bar chart. */
export function verticalTooltipPositions(hover: VerticalBarHover) {
  if (hover.stacked) {
    return stackedTooltipPositions(hover);
  }

  const { bandPos, bandWidth, datum, lines, plotHeight, scaleFor, squareSnap } =
    hover;

  const xPositions: Record<string, number> = {};
  const yPositions: Record<string, number> = {};
  const { gap, size } = groupedBarLayout(lines.length, bandWidth);

  for (const [index, line] of lines.entries()) {
    const value = datum[line.dataKey];

    if (!isNumber(value)) {
      continue;
    }

    const scale = scaleFor(line);
    const baselineY = scale(0) ?? plotHeight;
    const valueY = scale(value) ?? 0;

    yPositions[line.dataKey] =
      squareSnap && value > 0
        ? topSquareCenterY({
            barLengthPx: baselineY - valueY,
            baselineY,
            fit: squareSnap.fit,
            gap: squareSnap.squareGap,
            squareSize: size,
          })
        : valueY;

    xPositions[line.dataKey] = bandPos + index * (size + gap) + size / 2;
  }

  return { xPositions, yPositions };
}

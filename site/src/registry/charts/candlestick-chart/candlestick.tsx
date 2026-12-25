"use client";

import type { Transition } from "motion/react";
import type { ChartDatum } from "../chart-utils/chart-data";

import { memo, useMemo } from "react";

import { motion } from "motion/react";

import { useChart } from "../chart-core/chart-context";
import { useChartLegendHover } from "../chart-core/legend-hover";
import { transitionWithDelay } from "../chart-utils/animation";
import { readNumber } from "../chart-utils/chart-data";

const DEFAULT_POSITIVE = "url(#candlestick-positive)";
const DEFAULT_NEGATIVE = "url(#candlestick-negative)";

const SOLID_POSITIVE = "var(--color-success-foreground)";
const SOLID_NEGATIVE = "var(--color-destructive-foreground)";
const WICK_WIDTH = 1.5;

export interface CandlestickProps {
  /** Whether to animate the candlesticks. @default true */
  animate?: boolean;
  /** Optional pattern URL for negative candle body. */
  bodyPatternNegative?: string;
  /** Optional pattern URL for body only (e.g. url(#pattern)). When set, body is drawn solid first, then pattern overlaid and masked to the body rect. */
  bodyPatternPositive?: string;
  /** Opacity when another candle is hovered. @default 0.3 */
  fadedOpacity?: number;
  /** Inner border width on the body (drawn inside so it does not expand the shape). @default 0 */
  insideStrokeWidth?: number;
  /** Fill for negative candles. Color or url(#gradient). @default --color-destructive-foreground */
  negativeFill?: string;
  /** Fill for positive (close >= open) candles. Color or url(#gradient). @default --color-success-foreground */
  positiveFill?: string;
  /** Dim non-hovered candles on hover. @default true */
  showHoverFade?: boolean;
}

interface CandleGeometry {
  bodyHeight: number;
  bodyLeft: number;
  bodyPattern?: string;
  bodySolidFill: string;
  bodyTop: number;
  candleWidth: number;
  centerX: number;
  insideStrokeWidth: number;
  isPositive: boolean;
  time: number;
  wickFill: string;
  wickHeight: number;
  wickLeft: number;
  wickTop: number;
}

function getSolidColor(isPositive: boolean) {
  return isPositive ? SOLID_POSITIVE : SOLID_NEGATIVE;
}

function computeGeometries(
  renderData: ChartDatum[],
  xScale: (value: Date) => number | undefined,
  yScale: (value: number) => number | undefined,
  xAccessor: (d: ChartDatum) => Date,
  candleWidth: number,
  positiveFill: string,
  negativeFill: string,
  bodyPatternPositive: string | undefined,
  bodyPatternNegative: string | undefined,
  insideStrokeWidth: number
) {
  return renderData.map((d) => {
    const date = xAccessor(d);
    const open = readNumber(d, "open") ?? Number.NaN;
    const high = readNumber(d, "high") ?? Number.NaN;
    const low = readNumber(d, "low") ?? Number.NaN;
    const close = readNumber(d, "close") ?? Number.NaN;
    const centerX = xScale(date) ?? 0;
    const yHigh = yScale(high) ?? 0;
    const yLow = yScale(low) ?? 0;
    const yOpen = yScale(open) ?? 0;
    const yClose = yScale(close) ?? 0;
    const bodyTop = Math.min(yOpen, yClose);
    const bodyHeight = Math.abs(yClose - yOpen) || 1;
    const bodyLeft = centerX - candleWidth / 2;
    const wickTop = Math.min(yHigh, yLow);
    const wickHeight = Math.abs(yLow - yHigh) || 1;
    const isPositive = close >= open;
    const fill = isPositive ? positiveFill : negativeFill;
    const bodyPattern = isPositive ? bodyPatternPositive : bodyPatternNegative;
    const hasPatternOverlay = Boolean(bodyPattern);
    const bodySolidFill = hasPatternOverlay ? getSolidColor(isPositive) : fill;

    return {
      bodyHeight,
      bodyLeft,
      bodyPattern: hasPatternOverlay ? bodyPattern : undefined,
      bodySolidFill,
      bodyTop,
      candleWidth,
      centerX,
      insideStrokeWidth,
      isPositive,
      time: date.getTime(),
      wickFill: hasPatternOverlay ? bodySolidFill : fill,
      wickHeight,
      wickLeft: centerX - WICK_WIDTH / 2,
      wickTop,
    };
  });
}

function geometryDimOpacity(
  geometry: CandleGeometry,
  fadedOpacity: number,
  legendHoveredIndex: number | null,
  hoveredTime: number | null
) {
  if (legendHoveredIndex !== null) {
    const dimFromLegend =
      (legendHoveredIndex === 0 && !geometry.isPositive) ||
      (legendHoveredIndex === 1 && geometry.isPositive);

    return dimFromLegend ? fadedOpacity : 1;
  }

  if (hoveredTime !== null && geometry.time !== hoveredTime) {
    return fadedOpacity;
  }

  return 1;
}

const CandlestickBody = memo(({ geometry }: { geometry: CandleGeometry }) => {
  const {
    wickLeft,
    wickTop,
    wickHeight,
    wickFill,
    bodyLeft,
    bodyTop,
    bodyHeight,
    candleWidth,
    bodySolidFill,
    bodyPattern,
    insideStrokeWidth,
  } = geometry;

  return (
    <>
      <rect
        fill={wickFill}
        height={wickHeight}
        width={WICK_WIDTH}
        x={wickLeft}
        y={wickTop}
      />
      <rect
        fill={bodySolidFill}
        height={bodyHeight}
        rx={1}
        ry={1}
        stroke={bodySolidFill}
        strokeWidth={1}
        width={candleWidth}
        x={bodyLeft}
        y={bodyTop}
      />
      {bodyPattern !== undefined && bodyPattern !== "" ? (
        <rect
          fill={bodyPattern}
          height={bodyHeight}
          rx={1}
          ry={1}
          width={candleWidth}
          x={bodyLeft}
          y={bodyTop}
        />
      ) : null}
      {insideStrokeWidth > 0 ? (
        <rect
          fill="none"
          height={Math.max(0, bodyHeight - insideStrokeWidth)}
          rx={1}
          ry={1}
          stroke={bodySolidFill}
          strokeWidth={insideStrokeWidth}
          width={Math.max(0, candleWidth - insideStrokeWidth)}
          x={bodyLeft + insideStrokeWidth / 2}
          y={bodyTop + insideStrokeWidth / 2}
        />
      ) : null}
    </>
  );
});

CandlestickBody.displayName = "CandlestickBody";

const CandlestickBodies = memo(
  ({
    geometries,
    fadedOpacity,
    legendHoveredIndex,
    hoveredTime,
  }: {
    geometries: CandleGeometry[];
    fadedOpacity: number;
    legendHoveredIndex: number | null;
    hoveredTime: number | null;
  }) => (
    <>
      {geometries.map((geometry) => (
        <g
          key={geometry.time}
          opacity={geometryDimOpacity(
            geometry,
            fadedOpacity,
            legendHoveredIndex,
            hoveredTime
          )}
          // oxlint-disable-next-line shadcn/no-arbitrary-values -- the CSS keyword, Tailwind's own curve is a different one
          className="transition-opacity duration-150 ease-[ease-in-out]"
        >
          <CandlestickBody geometry={geometry} />
        </g>
      ))}
    </>
  )
);

CandlestickBodies.displayName = "CandlestickBodies";

interface AnimatedCandleProps {
  delay: number;
  enterTransition: Transition;
  geometry: CandleGeometry;
  revealEpoch: number;
}

function AnimatedCandle({
  geometry,
  delay,
  enterTransition,
  revealEpoch,
}: AnimatedCandleProps) {
  const t = transitionWithDelay(enterTransition, delay);
  const bodyOrigin = `${geometry.centerX}px ${geometry.bodyTop + geometry.bodyHeight / 2}px`;
  const wickCenterY = geometry.wickTop + geometry.wickHeight / 2;

  return (
    <motion.g
      animate={{ opacity: 1 }}
      initial={{ opacity: 0 }}
      key={`candle-enter-${geometry.time}-${revealEpoch}`}
      style={{ transformOrigin: `${geometry.centerX}px ${wickCenterY}px` }}
      transition={{ ...t, opacity: { duration: 0.15 } }}
    >
      <motion.rect
        animate={{ scaleY: 1 }}
        fill={geometry.wickFill}
        height={geometry.wickHeight}
        initial={{ scaleY: 0 }}
        style={{ transformOrigin: `${geometry.centerX}px ${wickCenterY}px` }}
        transition={t}
        width={WICK_WIDTH}
        x={geometry.wickLeft}
        y={geometry.wickTop}
      />
      <motion.rect
        animate={{ scaleY: 1 }}
        fill={geometry.bodySolidFill}
        height={geometry.bodyHeight}
        initial={{ scaleY: 0 }}
        rx={1}
        ry={1}
        stroke={geometry.bodySolidFill}
        strokeWidth={1}
        style={{ transformOrigin: bodyOrigin }}
        transition={t}
        width={geometry.candleWidth}
        x={geometry.bodyLeft}
        y={geometry.bodyTop}
      />
      {geometry.bodyPattern !== undefined && geometry.bodyPattern !== "" ? (
        <motion.rect
          animate={{ scaleY: 1 }}
          fill={geometry.bodyPattern}
          height={geometry.bodyHeight}
          initial={{ scaleY: 0 }}
          rx={1}
          ry={1}
          style={{ transformOrigin: bodyOrigin }}
          transition={t}
          width={geometry.candleWidth}
          x={geometry.bodyLeft}
          y={geometry.bodyTop}
        />
      ) : null}
    </motion.g>
  );
}

export function Candlestick({
  animate = true,
  positiveFill = DEFAULT_POSITIVE,
  negativeFill = DEFAULT_NEGATIVE,
  bodyPatternPositive,
  bodyPatternNegative,
  insideStrokeWidth = 0,
  fadedOpacity = 0.3,
  showHoverFade = true,
}: CandlestickProps) {
  const {
    data,
    xScale,
    yScale,
    xAccessor,
    animationDuration,
    enterTransition,
    revealEpoch = 0,
    isLoaded,
    bandWidth,
    columnWidth,
    hoveredCandleIndex,
  } = useChart();

  const { hoveredIndex: legendHoveredIndex } = useChartLegendHover();

  const candleWidth = Math.min(bandWidth ?? columnWidth * 0.8, columnWidth);

  const geometries = useMemo(
    () =>
      computeGeometries(
        data,
        xScale,
        yScale,
        xAccessor,
        candleWidth,
        positiveFill,
        negativeFill,
        bodyPatternPositive,
        bodyPatternNegative,
        insideStrokeWidth
      ),
    [
      data,
      xScale,
      yScale,
      xAccessor,
      candleWidth,
      positiveFill,
      negativeFill,
      bodyPatternPositive,
      bodyPatternNegative,
      insideStrokeWidth,
    ]
  );

  const hoveredTime = useMemo(() => {
    if (hoveredCandleIndex === undefined || hoveredCandleIndex === null) {
      return null;
    }

    const point = data[hoveredCandleIndex];

    return point ? xAccessor(point).getTime() : null;
  }, [hoveredCandleIndex, data, xAccessor]);

  const highlightGeometry = useMemo(() => {
    if (hoveredCandleIndex === undefined || hoveredCandleIndex === null) {
      return null;
    }

    const point = data[hoveredCandleIndex];

    if (!point) {
      return null;
    }

    return (
      computeGeometries(
        [point],
        xScale,
        yScale,
        xAccessor,
        candleWidth,
        positiveFill,
        negativeFill,
        bodyPatternPositive,
        bodyPatternNegative,
        insideStrokeWidth
      )[0] ?? null
    );
  }, [
    hoveredCandleIndex,
    data,
    xScale,
    yScale,
    xAccessor,
    candleWidth,
    positiveFill,
    negativeFill,
    bodyPatternPositive,
    bodyPatternNegative,
    insideStrokeWidth,
  ]);

  const defaultEnter: Transition = {
    bounce: 0.15,
    duration: 0.8,
    type: "spring",
  };

  const enter = enterTransition ?? defaultEnter;

  const staggerDelayMs =
    data.length > 0 ? (animationDuration * 0.6) / data.length : 0;

  if (animate && !isLoaded) {
    return (
      <g data-slot="chart-candlesticks">
        {geometries.map((geometry, index) => (
          <AnimatedCandle
            delay={(index * staggerDelayMs) / 1000}
            enterTransition={enter}
            geometry={geometry}
            key={geometry.time}
            revealEpoch={revealEpoch}
          />
        ))}
      </g>
    );
  }

  return (
    <g data-slot="chart-candlesticks">
      <CandlestickBodies
        fadedOpacity={fadedOpacity}
        geometries={geometries}
        hoveredTime={showHoverFade ? hoveredTime : null}
        legendHoveredIndex={legendHoveredIndex}
      />
      {highlightGeometry ? (
        <g>
          <CandlestickBody geometry={highlightGeometry} />
        </g>
      ) : null}
    </g>
  );
}

Candlestick.displayName = "Candlestick";

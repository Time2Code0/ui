"use client";

import type { ScaleBand } from "d3-scale";
import type { Transition } from "motion/react";
import type { ChartDatum } from "../chart-utils/chart-data";
import type { BarBox, BarSlot } from "./bar-geometry";

import { memo, useMemo } from "react";

import { cn } from "cn";
import { motion } from "motion/react";

import {
  chartCssVars,
  useChart,
  useChartStable,
} from "../chart-core/chart-context";
import { transitionWithDelay } from "../chart-utils/animation";
import { valueLabelFmt } from "../chart-utils/formatters";
import { isNumber } from "../chart-utils/type-guards";
import { barDepthAndRise, barDepthMaxDepth } from "./bar-depth";
import {
  horizontalBarBox,
  resolveBarStaggerDelay,
  verticalBarBox,
} from "./bar-geometry";
import { useBarSeries } from "./use-bar-series";

export type BarLineCap = "round" | "butt" | number;

export type BarAnimationType = "grow" | "fade";

function barDepthPerspectiveRise(
  barScale: ScaleBand<string>,
  bandWidth: number,
  barXAccessor: (d: ChartDatum) => string,
  innerWidth: number,
  datum: ChartDatum,
  topY: number,
  baselineY: number
) {
  const centerX = innerWidth / 2;

  if (centerX <= 0) {
    return 0;
  }

  const maxDepth = barDepthMaxDepth(barScale.step(), bandWidth);
  const bandX = barScale(barXAccessor(datum)) ?? 0;
  const cx = bandX + bandWidth / 2;
  const absOffset = Math.min(1, Math.abs((cx - centerX) / centerX));
  const naturalHeight = Math.abs(baselineY - topY);

  return barDepthAndRise(absOffset, naturalHeight, maxDepth).perspectiveRise;
}

export interface BarProps {
  /** Whether to animate the bars. @default true */
  animate?: boolean;
  /** Animation type: "grow" (height) or "fade" (opacity + blur). @default "grow" */
  animationType?: BarAnimationType;
  /** Key in data to use for y values */
  dataKey: string;
  /** Opacity when not hovered (when another bar is hovered). @default 0.3 */
  fadedOpacity?: number;
  /** Fill color for the bar. Can be a color, gradient url, or pattern url. @default var(--color-chart-1) */
  fill?: string;
  /** Gap between grouped bars in pixels. @default 4 */
  groupGap?: number;
  /** Line cap style for bar ends: "round", "butt", or a number for custom radius. @default "round" */
  lineCap?: BarLineCap;
  /** Minimum rendered bar height in px (non-stacked, vertical). Floors short or
   * zero-value bars so they stay visible. Pair with the same value on
   * `<BarDepthProvider minBarHeight>` when using the 3D surfaces. @default 0 */
  minBarHeight?: number;
  /** Shrink each positive bar's top by its perspective rise so the front face
   * lines up with `<BarDepthBack>`'s lid (instead of the lid sitting above the
   * front face). Pass `true` whenever the chart also renders the bar-depth 3D
   * surfaces. @default false */
  perspective?: boolean;
  /** Show the formatted value inside each bar when it fits. @default false */
  showValue?: boolean;
  /** Gap between stacked bars in pixels. @default 0 */
  stackGap?: number;
  /** Stagger delay between bars in seconds. Auto-calculated if not provided. */
  staggerDelay?: number;
  /** Color for tooltip dot. Use when fill is a gradient/pattern. @default fill */
  stroke?: string;
  /** Optional class for value labels. */
  valueLabelClassName?: string;
  /** Text color for values displayed inside bars. @default "white" */
  valueLabelColor?: string;
  /** Format values displayed inside bars. Defaults to English integers. */
  valueLabelFormatter?: (value: number) => string;
  /**
   * Label text direction. `auto` uses horizontal text, then rotates if needed.
   * @default "auto"
   */
  valueLabelOrientation?: BarValueLabelOrientation;
  /**
   * Position of the label inside the bar. On horizontal bars `"top"` is the
   * value end (right) and `"bottom"` the base (left). Centered when omitted.
   * @default "center"
   */
  valueLabelPosition?: BarValueLabelPosition;
  /** Y-scale group id for vertical bars (Recharts `yAxisId`). @default "left" */
  yAxisId?: string | number;
}

interface BarInnerProps extends BarProps {
  bandWidth: number;
  barScale: ScaleBand<string>;
  barXAccessor: (d: ChartDatum) => string;
}

interface BarValueLabel {
  rotated: boolean;
  text: string;
  x: number;
  y: number;
}

interface StaticBarProps {
  box: BarBox;
  cornerRadius: number;
  fadedOpacity: number;
  fill: string;
  isFaded: boolean;
  valueLabel: BarValueLabel | null;
  valueLabelClassName?: string;
  valueLabelColor: string;
}

interface AnimatedBarProps extends StaticBarProps {
  animationType: BarAnimationType;
  enterTransition?: Transition;
  growOrigin: number;
  index: number;
  isHorizontal: boolean;
  revealEpoch: number;
  staggerDelay: number;
}

function valueLabelAttrs({ rotated, x, y }: BarValueLabel) {
  return {
    dominantBaseline: "middle",
    fontSize: 12,
    fontWeight: 600,
    textAnchor: "middle",
    transform: rotated ? `rotate(-90 ${x} ${y})` : undefined,
    x,
    y,
  } as const;
}

function StaticBar({
  box,
  cornerRadius,
  fadedOpacity,
  fill,
  isFaded,
  valueLabel,
  valueLabelClassName,
  valueLabelColor,
}: StaticBarProps) {
  const opacity = isFaded ? fadedOpacity : 1;

  return (
    <g>
      <rect
        {...box}
        // oxlint-disable-next-line shadcn/no-arbitrary-values -- the CSS keyword, Tailwind's own curve is a different one
        className="cursor-default transition-opacity duration-150 ease-[ease-in-out]"
        fill={fill}
        opacity={opacity}
        rx={cornerRadius}
        ry={cornerRadius}
      />
      {valueLabel ? (
        <text
          {...valueLabelAttrs(valueLabel)}
          className={cn(
            // oxlint-disable-next-line shadcn/no-arbitrary-values -- the CSS keyword, Tailwind's own curve is a different one
            "transition-opacity duration-150 ease-[ease-in-out]",
            valueLabelClassName
          )}
          fill={valueLabelColor}
          opacity={opacity}
        >
          {valueLabel.text}
        </text>
      ) : null}
    </g>
  );
}

function AnimatedBar({
  animationType,
  box,
  cornerRadius,
  enterTransition,
  fadedOpacity,
  fill,
  growOrigin,
  index,
  isFaded,
  isHorizontal,
  revealEpoch,
  staggerDelay,
  valueLabel,
  valueLabelClassName,
  valueLabelColor,
}: AnimatedBarProps) {
  const enterAnim = transitionWithDelay(enterTransition, index * staggerDelay);
  const opacity = isFaded ? fadedOpacity : 1;

  const label = valueLabel ? (
    <motion.text
      {...valueLabelAttrs(valueLabel)}
      animate={{ opacity }}
      className={valueLabelClassName}
      fill={valueLabelColor}
      initial={{ opacity: 0 }}
      transition={enterAnim}
    >
      {valueLabel.text}
    </motion.text>
  ) : null;

  if (animationType === "fade") {
    return (
      <g>
        <motion.rect
          {...box}
          animate={{ filter: "blur(0px)", opacity }}
          fill={fill}
          initial={{ filter: "blur(2px)", opacity: 0 }}
          key={`fade-${index}-${revealEpoch}`}
          rx={cornerRadius}
          ry={cornerRadius}
          transition={enterAnim}
        />
        {label}
      </g>
    );
  }

  return (
    <g
      // oxlint-disable-next-line shadcn/no-arbitrary-values -- the CSS keyword, Tailwind's own curve is a different one
      className="transition-opacity duration-150 ease-[ease-in-out]"
      opacity={opacity}
    >
      <motion.rect
        animate={{ ...box }}
        fill={fill}
        initial={
          isHorizontal
            ? { ...box, width: 0, x: growOrigin }
            : { ...box, height: 0, y: growOrigin }
        }
        key={`grow-${index}-${revealEpoch}`}
        rx={cornerRadius}
        ry={cornerRadius}
        transition={enterAnim}
      />
      {label}
    </g>
  );
}

const LABEL_LINE_HEIGHT = 12;

const LABEL_INSET = 6;

const MIN_CROSS_SIZE = LABEL_LINE_HEIGHT + 6;

function getBarValueLabelLayout({
  x,
  y,
  width,
  height,
  labelWidth,
  isHorizontal,
  orientation,
  position,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  labelWidth: number;
  isHorizontal: boolean;
  orientation: BarValueLabelOrientation;
  position: BarValueLabelPosition;
}) {
  const normalFits = width >= labelWidth + 10 && height >= MIN_CROSS_SIZE;
  const rotatedFits = height >= labelWidth + 10 && width >= MIN_CROSS_SIZE;
  let fits = normalFits || rotatedFits;

  if (orientation === "horizontal") {
    fits = normalFits;
  } else if (orientation === "vertical") {
    fits = rotatedFits;
  }

  const rotated =
    fits &&
    (orientation === "vertical" || (orientation === "auto" && !normalFits));

  const extentX = rotated ? LABEL_LINE_HEIGHT : labelWidth;
  const extentY = rotated ? labelWidth : LABEL_LINE_HEIGHT;

  let labelX = x + width / 2;
  let labelY = y + height / 2;

  if (isHorizontal) {
    if (position === "top") {
      labelX = x + width - LABEL_INSET - extentX / 2;
    } else if (position === "bottom") {
      labelX = x + LABEL_INSET + extentX / 2;
    }
  } else if (position === "top") {
    labelY = y + LABEL_INSET + extentY / 2;
  } else if (position === "bottom") {
    labelY = y + height - LABEL_INSET - extentY / 2;
  }

  return { fits, rotated, x: labelX, y: labelY };
}

function resolveValueLabel(
  box: BarBox,
  value: number,
  isHorizontal: boolean,
  {
    showValue = false,
    valueLabelFormatter = valueLabelFmt,
    valueLabelOrientation = "auto",
    valueLabelPosition = "center",
  }: Pick<
    BarProps,
    | "showValue"
    | "valueLabelFormatter"
    | "valueLabelOrientation"
    | "valueLabelPosition"
  >
) {
  if (!showValue) {
    return null;
  }

  const text = valueLabelFormatter(value);

  const layout = getBarValueLabelLayout({
    ...box,
    isHorizontal,
    labelWidth: text.length * 7.2,
    orientation: valueLabelOrientation,
    position: valueLabelPosition,
  });

  return layout.fits && text !== "" ? { ...layout, text } : null;
}

const BarInner = memo(
  ({
    dataKey,
    yAxisId,
    fill = chartCssVars.linePrimary,
    lineCap = "round",
    animate = true,
    animationType = "grow",
    fadedOpacity = 0.3,
    staggerDelay,
    stackGap = 0,
    groupGap = 4,
    perspective = false,
    minBarHeight = 0,
    valueLabelColor = "white",
    valueLabelClassName,
    barScale,
    bandWidth,
    barXAccessor,
    ...labelProps
  }: BarInnerProps) => {
    const {
      data,
      yScale: chartYScale,
      innerHeight,
      innerWidth,
      isLoaded,
      hoveredBarIndex,
      orientation,
      stacked,
      stackOffsets,
      animationDuration,
      enterTransition,
      revealEpoch = 0,
    } = useChart();

    const calculatedStaggerDelay =
      staggerDelay ?? resolveBarStaggerDelay(animationDuration, data.length);

    const isHorizontal = orientation === "horizontal";

    const { barWidth, isLegendDimmed, seriesCount, seriesIndex, valueScale } =
      useBarSeries({ bandWidth, dataKey, groupGap, yAxisId });

    const isLastSeries = seriesIndex === seriesCount - 1;

    const cornerRadius = useMemo(() => {
      if (perspective) {
        return 0;
      }

      if (isNumber(lineCap)) {
        return lineCap;
      }

      if (lineCap === "round" && barWidth) {
        return Math.min(barWidth / 2, 8);
      }

      return 0;
    }, [lineCap, barWidth, perspective]);

    const scale = isHorizontal ? chartYScale : valueScale;
    const zeroPos = scale(0) ?? (isHorizontal ? 0 : innerHeight);
    const isTopOfStack = stacked !== true || isLastSeries;
    const isRounded = isTopOfStack || stackGap > 0;
    const isEntering = animate && !isLoaded;

    const getBarBox = (d: ChartDatum, index: number, value: number) => {
      const slot: BarSlot = {
        bandPos: barScale(barXAccessor(d)) ?? 0,
        barWidth,
        groupGap,
        seriesCount,
        seriesIndex,
        stackGap,
        stackOffset:
          stacked === true && stackOffsets
            ? (stackOffsets.get(index)?.get(dataKey) ?? 0)
            : undefined,
        stacked: stacked === true,
        value,
        valueScale: scale,
      };

      if (isHorizontal) {
        return horizontalBarBox(slot);
      }

      const { box, isFloored } = verticalBarBox(
        slot,
        innerHeight,
        minBarHeight
      );

      if (!(perspective && value > 0 && !isFloored && isTopOfStack)) {
        return box;
      }

      const rise = barDepthPerspectiveRise(
        barScale,
        bandWidth,
        barXAccessor,
        innerWidth,
        d,
        box.y,
        zeroPos
      );

      const trim = Math.min(rise, Math.max(0, box.height - 1));

      return { ...box, height: box.height - trim, y: box.y + trim };
    };

    return (
      <g data-slot="bar-series">
        {data.map((d, i) => {
          const value = d[dataKey];

          if (!isNumber(value)) {
            return null;
          }

          const box = getBarBox(d, i, value);

          const isFaded =
            (hoveredBarIndex !== null && hoveredBarIndex !== i) ||
            isLegendDimmed;

          const barProps = {
            box,
            cornerRadius: isRounded ? cornerRadius : 0,
            fadedOpacity,
            fill,
            isFaded,
            valueLabel: resolveValueLabel(box, value, isHorizontal, labelProps),
            valueLabelClassName,
            valueLabelColor,
          };

          const barKey = `bar-${dataKey}-${barXAccessor(d)}`;

          return isEntering ? (
            <AnimatedBar
              {...barProps}
              animationType={animationType}
              enterTransition={enterTransition}
              growOrigin={isHorizontal && stacked === true ? box.x : zeroPos}
              index={i}
              isHorizontal={isHorizontal}
              key={barKey}
              revealEpoch={revealEpoch}
              staggerDelay={calculatedStaggerDelay}
            />
          ) : (
            <StaticBar {...barProps} key={barKey} />
          );
        })}
      </g>
    );
  }
);

BarInner.displayName = "BarInner";

export function Bar(props: BarProps) {
  const { barScale, bandWidth, barXAccessor } = useChartStable();

  if (!(
    barScale &&
    bandWidth !== undefined &&
    bandWidth !== 0 &&
    barXAccessor
  )) {
    console.warn("Bar component must be used within a BarChart");

    return null;
  }

  return (
    <BarInner
      {...props}
      bandWidth={bandWidth}
      barScale={barScale}
      barXAccessor={barXAccessor}
    />
  );
}

Bar.displayName = "Bar";

export type BarValueLabelOrientation = "auto" | "horizontal" | "vertical";

export type BarValueLabelPosition = "top" | "center" | "bottom";

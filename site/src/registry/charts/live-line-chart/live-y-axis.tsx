"use client";

import { memo, useMemo, useState } from "react";
import { createPortal } from "react-dom";

import { cn } from "cn";
import { AnimatePresence, motion } from "motion/react";

import {
  useChartPortalContainer,
  useChartStable,
} from "../chart-core/chart-context";
import { readYDomain } from "../chart-core/y-axis-scales";

function pickNiceInterval(
  valRange: number,
  chartHeight: number,
  minGap: number,
  prevInterval: number
) {
  if (valRange <= 0 || chartHeight <= 0) {
    return 1;
  }

  const pxPerUnit = chartHeight / valRange;

  if (prevInterval > 0) {
    const px = prevInterval * pxPerUnit;

    if (px >= minGap * 0.5 && px <= minGap * 3) {
      return prevInterval;
    }
  }

  const divisorSets = [
    [2, 2.5, 2],
    [2, 2, 2.5],
    [2.5, 2, 2],
  ];

  let best = Number.POSITIVE_INFINITY;

  for (const divs of divisorSets) {
    let span = 10 ** Math.ceil(Math.log10(valRange));
    let i = 0;
    let d = divs[i % 3] ?? 2;

    while ((span / d) * pxPerUnit >= minGap) {
      span /= d;
      i += 1;
      d = divs[i % 3] ?? 2;
    }

    if (span < best) {
      best = span;
    }
  }

  return best === Number.POSITIVE_INFINITY ? valRange / 5 : best;
}

const EDGE_FADE_PX = 28;

function edgeOpacity(y: number, chartHeight: number) {
  const fromEdge = Math.min(y, chartHeight - y);

  if (fromEdge >= EDGE_FADE_PX) {
    return 1;
  }

  if (fromEdge <= 0) {
    return 0;
  }

  return fromEdge / EDGE_FADE_PX;
}

export interface LiveYAxisProps {
  /** Allow decimal tick values. @default true */
  allowDecimals?: boolean;
  /** Value formatter */
  formatValue?: (v: number) => string;
  /** Minimum pixel gap between labels. @default 36 */
  minGap?: number;
  /** Position. @default "left" */
  position?: "left" | "right";
}

const tickSpring = { damping: 24, stiffness: 180, type: "spring" as const };

export function LiveYAxis(props: LiveYAxisProps) {
  const { containerRef } = useChartStable();

  const container = useChartPortalContainer(containerRef);

  if (!container) {
    return null;
  }

  return <LiveYAxisInner {...props} container={container} />;
}

const formatTwoDecimals = (value: number) => value.toFixed(2);

const LiveYAxisInner = memo(
  ({
    minGap = 36,
    position = "left",
    formatValue = formatTwoDecimals,
    allowDecimals = true,
    container,
  }: LiveYAxisProps & { container: HTMLDivElement }) => {
    const { yScale, margin, innerHeight } = useChartStable();
    const [prevInterval, setPrevInterval] = useState(0);

    const [minVal, maxVal] = readYDomain(yScale);
    const valRange = maxVal - minVal;

    const interval = useMemo(
      () => pickNiceInterval(valRange, innerHeight, minGap, prevInterval),
      [valRange, innerHeight, minGap, prevInterval]
    );

    if (!Object.is(interval, prevInterval)) {
      setPrevInterval(interval);
    }

    const stableTickValues = useMemo(() => {
      if (interval <= 0 || valRange <= 0) {
        return [];
      }

      const expandedMin = minVal - interval * 0.5;
      const expandedMax = maxVal + interval * 0.5;
      const first = Math.ceil(expandedMin / interval) * interval;
      const values: number[] = [];

      for (let v = first; v <= expandedMax; v += interval) {
        const rounded = Math.round(v * 1e10) / 1e10;
        const isDecimal = !Number.isInteger(rounded);

        if (isDecimal && !allowDecimals) {
          continue;
        }

        values.push(rounded);
      }

      return values;
    }, [interval, minVal, maxVal, valRange, allowDecimals]);

    const tickData = useMemo(
      () =>
        stableTickValues
          .map((value) => {
            const y = yScale(value) ?? 0;

            return {
              edgeAlpha: edgeOpacity(y, innerHeight),
              key: value.toPrecision(10),
              label: formatValue(value),
              value,
              y,
            };
          })
          .filter((t) => t.y >= -10 && t.y <= innerHeight + 10),
      [stableTickValues, yScale, innerHeight, formatValue]
    );

    const isLeft = position === "left";

    const boxStyle: React.CSSProperties &
      Record<`--${string}`, string | number> = {
      "--chart-height": `${innerHeight}px`,
      "--chart-top": `${margin.top}px`,
      "--chart-width": `${isLeft ? margin.left : margin.right}px`,
    };

    return createPortal(
      <div className="pointer-events-none absolute inset-0">
        <div
          className={cn(
            "absolute top-(--chart-top) h-(--chart-height) w-(--chart-width) overflow-hidden",
            isLeft ? "left-0" : "right-0"
          )}
          style={boxStyle}
        >
          <AnimatePresence initial={false}>
            {tickData.map((tick) => (
              <motion.div
                animate={{ opacity: tick.edgeAlpha, y: tick.y }}
                className={cn(
                  "absolute w-full",
                  isLeft ? "right-0 pe-2 text-end" : "left-0 ps-2 text-start"
                )}
                exit={{ opacity: 0 }}
                initial={{ opacity: 0, y: tick.y }}
                key={tick.key}
                transition={tickSpring}
              >
                <span className="font-mono text-xs whitespace-nowrap text-foreground-muted">
                  {tick.label}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>,
      container
    );
  }
);

LiveYAxisInner.displayName = "LiveYAxisInner";

LiveYAxis.displayName = "LiveYAxis";

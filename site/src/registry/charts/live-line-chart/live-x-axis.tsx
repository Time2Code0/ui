"use client";

import { memo, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";

import { motion, useSpring } from "motion/react";

import {
  useChart,
  useChartPortalContainer,
  useChartStable,
} from "../chart-core/chart-context";
import { hmsTimeFmt } from "../chart-utils/formatters";

const TICKER_HALF_WIDTH = 50;
const FADE_BUFFER = 20;

const crosshairSpringConfig = { damping: 30, stiffness: 300 };

function labelFadeOpacity(
  labelX: number,
  crosshairX: number | null,
  isHovering: boolean
) {
  if (!isHovering || crosshairX === null) {
    return 1;
  }

  const distance = Math.abs(labelX - crosshairX);

  if (distance < TICKER_HALF_WIDTH) {
    return 0;
  }

  if (distance < TICKER_HALF_WIDTH + FADE_BUFFER) {
    return (distance - TICKER_HALF_WIDTH) / FADE_BUFFER;
  }

  return 1;
}

export interface LiveXAxisProps {
  /** Time formatter. Defaults to `HH:MM:SS`. */
  formatTime?: (t: number) => string;
  /** Number of time labels. @default 5 */
  numTicks?: number;
}

const defaultFormatTime = (t: number) => hmsTimeFmt.format(new Date(t));

export function LiveXAxis(props: LiveXAxisProps) {
  const { containerRef } = useChartStable();

  const container = useChartPortalContainer(containerRef);

  if (!container) {
    return null;
  }

  return <LiveXAxisInner {...props} container={container} />;
}

const LiveXAxisInner = memo(
  ({
    numTicks = 5,
    formatTime = defaultFormatTime,
    container,
  }: LiveXAxisProps & { container: HTMLDivElement }) => {
    const { xScale, margin, tooltipData } = useChart();

    const domain = xScale.domain();
    const startMs = domain[0]?.getTime() ?? 0;
    const endMs = domain[1]?.getTime() ?? 0;

    const labels = useMemo(() => {
      const step = (endMs - startMs) / (numTicks - 1);

      return Array.from({ length: numTicks }, (_, i) => {
        const t = startMs + i * step;
        const x = (xScale(new Date(t)) ?? 0) + margin.left;

        return { label: formatTime(t), stableKey: i, x };
      });
    }, [startMs, endMs, numTicks, xScale, margin.left, formatTime]);

    const isHovering = tooltipData !== null;
    const crosshairX = tooltipData ? tooltipData.x + margin.left : null;

    const pillLabel = useMemo(() => {
      if (!tooltipData) {
        return null;
      }

      const timeMs = xScale.invert(tooltipData.x).getTime();

      return formatTime(timeMs);
    }, [tooltipData, xScale, formatTime]);

    const pillX = tooltipData ? tooltipData.x + margin.left : 0;
    const animatedPillX = useSpring(pillX, crosshairSpringConfig);

    useEffect(() => {
      animatedPillX.set(pillX);
    }, [animatedPillX, pillX]);

    return createPortal(
      <div className="pointer-events-none absolute inset-0">
        {labels.map((l) => {
          const positionStyle: React.CSSProperties &
            Record<`--${string}`, string | number> = {
            "--chart-left": `${l.x}px`,
          };

          return (
            <div
              className="absolute bottom-3 left-(--chart-left) flex w-0 justify-center"
              key={l.stableKey}
              style={positionStyle}
            >
              <motion.span
                animate={{
                  opacity: labelFadeOpacity(l.x, crosshairX, isHovering),
                }}
                className="text-xs whitespace-nowrap text-foreground-muted"
                transition={{ duration: 0.15, ease: "easeOut" }}
              >
                {l.label}
              </motion.span>
            </div>
          );
        })}

        {isHovering && pillLabel !== null && pillLabel !== "" && (
          <motion.div
            className="absolute bottom-1 z-50"
            style={{ left: animatedPillX, x: "-50%" }}
          >
            {/* oxlint-disable-next-line shadcn/no-raw-colors -- the marker is inverted and stays neutral in every theme */}
            <div className="overflow-hidden rounded-full bg-zinc-900 px-4 py-1 text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900">
              <span className="text-sm font-medium whitespace-nowrap">
                {pillLabel}
              </span>
            </div>
          </motion.div>
        )}
      </div>,
      container
    );
  }
);

LiveXAxisInner.displayName = "LiveXAxisInner";

LiveXAxis.displayName = "LiveXAxis";

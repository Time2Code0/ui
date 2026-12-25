"use client";

import { memo, useMemo } from "react";
import { createPortal } from "react-dom";

import { cn } from "cn";
import { motion } from "motion/react";

import {
  useChart,
  useChartPortalContainer,
  useChartStable,
} from "../chart-core/chart-context";

export interface BarYAxisProps {
  /** Maximum number of labels to show. @default 20 */
  maxLabels?: number;
  /** Whether to show all labels or skip some for dense data. @default true */
  showAllLabels?: boolean;
}

interface BarYAxisLabelProps {
  bandHeight: number;
  isHovered: boolean;
  label: string;
  y: number;
}

function BarYAxisLabel({
  label,
  y,
  bandHeight,
  isHovered,
}: BarYAxisLabelProps) {
  const boxStyle: React.CSSProperties & Record<`--${string}`, string | number> =
    { "--chart-height": `${bandHeight}px`, "--chart-top": `${y}px` };

  return (
    <div
      className="absolute inset-e-0 top-(--chart-top) flex h-(--chart-height) items-center justify-end pe-2"
      style={boxStyle}
    >
      <motion.span
        animate={{
          color: isHovered
            ? "var(--color-foreground)"
            : "var(--color-foreground-muted)",
          opacity: isHovered ? 1 : 0.7,
        }}
        className={cn("max-w-17.5 truncate text-end text-xs whitespace-nowrap")}
        initial={{
          color: "var(--color-foreground-muted)",
          opacity: 0.7,
        }}

        transition={{ duration: 0.15 }}
      >
        {label}
      </motion.span>
    </div>
  );
}

export function BarYAxis(props: BarYAxisProps) {
  const { containerRef, barScale } = useChartStable();

  const container = useChartPortalContainer(containerRef);

  if (!container) {
    return null;
  }

  if (!barScale) {
    return null;
  }

  return <BarYAxisInner {...props} container={container} />;
}

const BarYAxisInner = memo(
  ({
    showAllLabels = true,
    maxLabels = 20,
    container,
  }: BarYAxisProps & { container: HTMLDivElement }) => {
    const { margin, barScale, bandWidth, barXAccessor, data, hoveredBarIndex } =
      useChart();

    const labelsToShow = useMemo(() => {
      if (!(
        barScale &&
        bandWidth !== undefined &&
        bandWidth !== 0 &&
        barXAccessor
      )) {
        return [];
      }

      const allLabels = data.map((d, i) => {
        const label = barXAccessor(d);
        const bandY = barScale(label) ?? 0;
        const y = bandY + margin.top;

        return { bandHeight: bandWidth, index: i, label, y };
      });

      if (showAllLabels || allLabels.length <= maxLabels) {
        return allLabels;
      }

      const step = Math.ceil(allLabels.length / maxLabels);

      return allLabels.filter((_, i) => i % step === 0);
    }, [
      barScale,
      bandWidth,
      barXAccessor,
      data,
      margin.top,
      showAllLabels,
      maxLabels,
    ]);

    const sizeStyle: React.CSSProperties &
      Record<`--${string}`, string | number> = {
      "--chart-width": `${margin.left}px`,
    };

    return createPortal(
      <div
        className="pointer-events-none absolute top-0 bottom-0 left-0 w-(--chart-width)"
        style={sizeStyle}
      >
        {labelsToShow.map((item) => (
          <BarYAxisLabel
            bandHeight={item.bandHeight}
            isHovered={hoveredBarIndex === item.index}
            key={`${item.label}-${item.y}`}
            label={item.label}
            y={item.y}
          />
        ))}
      </div>,
      container
    );
  }
);

BarYAxisInner.displayName = "BarYAxisInner";

BarYAxis.displayName = "BarYAxis";

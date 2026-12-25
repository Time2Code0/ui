"use client";

import type { ReactNode } from "react";

// oxlint-disable-next-line outtrue/wrapped-libraries -- the bars use the color of their series, which the Progress component does not offer
import { Progress } from "@base-ui/react/progress";
import { cn } from "cn";

import { intFmt } from "../chart-utils/formatters";

export interface LegendItem {
  /** Item color */
  color: string;
  /** Display label */
  label: string;
  /** Maximum value (for progress bar calculation) */
  maxValue?: number;
  /** Current value */
  value: number;
}

export interface ChartLegendProps {
  /** Additional class name for the container */
  className?: string;
  /** Format function for displaying values. @default (value) => value.toLocaleString() */
  formatValue?: (value: number) => string;
  /** Currently hovered index (for highlight effect) */
  hoveredIndex?: number | null;
  /** Class name for each legend item */
  itemClassName?: string;
  /** Legend items to display */
  items: LegendItem[];
  /** Class name for the label */
  labelClassName?: string;
  /** Callback when an item is hovered */
  onHover?: (index: number | null) => void;
  /** Custom render function for legend items */
  renderItem?: (props: {
    item: LegendItem;
    index: number;
    isHovered: boolean;
    isFaded: boolean;
    percentage: number;
  }) => ReactNode;
  /** Show color marker dot. @default true */
  showMarker?: boolean;
  /** Show percentage value. @default showProgress */
  showPercentage?: boolean;
  /** Show progress bars. @default false */
  showProgress?: boolean;
  /** Show numeric value column. @default true */
  showValue?: boolean;
  /** Title shown above the legend */
  title?: string;
  /** Class name for the title */
  titleClassName?: string;
  /** Class name for the value */
  valueClassName?: string;
}

interface ProgressItemProps {
  formatValue: (value: number) => string;
  item: LegendItem;
  labelClassName: string;
  showMarker: boolean;
  showPercentage: boolean;
  showValue: boolean;
  valueClassName: string;
}

function ProgressItem({
  item,
  showMarker,
  showValue,
  showPercentage,
  formatValue,
  labelClassName,
  valueClassName,
}: ProgressItemProps) {
  const percentage =
    item.maxValue !== undefined && item.maxValue !== 0
      ? (item.value / item.maxValue) * 100
      : 0;

  const colorStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-background-color": item.color,
  };

  const colorStyle2: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-background-color": item.color,
  };

  return (
    <Progress.Root
      className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1"
      max={item.maxValue}
      value={item.value}
    >
      {showMarker && (
        <div
          className="size-2.5 shrink-0 rounded-full bg-(--chart-background-color)"
          style={colorStyle}
        />
      )}

      <Progress.Label className={cn("text-foreground", labelClassName)}>
        {item.label}
      </Progress.Label>

      {showValue ? (
        <span className={cn("text-foreground-muted", valueClassName)}>
          {formatValue(item.value)}
        </span>
      ) : null}

      <Progress.Track className="col-span-full h-1.5 overflow-hidden rounded-full bg-foreground/10">
        <Progress.Indicator
          className="h-full rounded-full bg-(--chart-background-color) transition-all duration-500"
          style={colorStyle2}
        />
      </Progress.Track>

      {showPercentage && (
        <span className="col-start-3 text-xs text-foreground-muted tabular-nums">
          {percentage.toFixed(0)}%
        </span>
      )}
    </Progress.Root>
  );
}

interface SimpleItemProps {
  formatValue: (value: number) => string;
  item: LegendItem;
  labelClassName: string;
  showMarker: boolean;
  showValue: boolean;
  valueClassName: string;
}

function SimpleItem({
  item,
  showMarker,
  showValue,
  formatValue,
  labelClassName,
  valueClassName,
}: SimpleItemProps) {
  const colorStyle3: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-background-color": item.color,
  };

  return (
    <div className="flex items-center gap-3">
      {showMarker && (
        <div
          className="size-2.5 shrink-0 rounded-full bg-(--chart-background-color)"
          style={colorStyle3}
        />
      )}

      <span className={cn("flex-1 text-foreground", labelClassName)}>
        {item.label}
      </span>

      {showValue ? (
        <span className={cn("text-foreground-muted", valueClassName)}>
          {formatValue(item.value)}
        </span>
      ) : null}
    </div>
  );
}

export function ChartLegend({
  items,
  hoveredIndex = null,
  onHover,
  showProgress = false,
  showMarker = true,
  showValue = true,
  showPercentage,
  formatValue = intFmt,
  title,
  className = "",
  titleClassName = "text-sm font-semibold",
  itemClassName = "",
  labelClassName = "text-sm font-medium",
  valueClassName = "text-sm tabular-nums",
  renderItem,
}: ChartLegendProps) {
  const displayPercentage = showPercentage ?? showProgress;

  return (
    <div
      className={cn("flex flex-col gap-2", className)}
      data-slot="chart-legend"
    >
      {title !== undefined && title !== "" && (
        <h3 className={cn("mb-1 text-foreground", titleClassName)}>{title}</h3>
      )}
      {items.map((item, i) => {
        const percentage =
          item.maxValue !== undefined && item.maxValue !== 0
            ? (item.value / item.maxValue) * 100
            : 0;

        const isHovered = hoveredIndex === i;
        const isFaded = hoveredIndex !== null && hoveredIndex !== i;

        if (renderItem) {
          return (
            <div
              data-hovered={isHovered ? "" : undefined}
              key={`legend-${item.label}-${item.value}`}
              onMouseEnter={() => onHover?.(i)}
              onMouseLeave={() => onHover?.(null)}
            >
              {renderItem({ index: i, isFaded, isHovered, item, percentage })}
            </div>
          );
        }

        return (
          <div
            className={cn(
              "cursor-pointer rounded-lg px-2 py-1.5 transition-all duration-150 ease-out",
              isHovered && "bg-accent",
              isFaded && "opacity-40",
              itemClassName
            )}
            data-hovered={isHovered ? "" : undefined}
            key={`legend-${item.label}-${item.value}`}
            onMouseEnter={() => onHover?.(i)}
            onMouseLeave={() => onHover?.(null)}
          >
            {showProgress &&
            item.maxValue !== undefined &&
            item.maxValue !== 0 ? (
              <ProgressItem
                formatValue={formatValue}
                item={item}
                labelClassName={labelClassName}
                showMarker={showMarker}
                showPercentage={displayPercentage}
                showValue={showValue}
                valueClassName={valueClassName}
              />
            ) : (
              <SimpleItem
                formatValue={formatValue}
                item={item}
                labelClassName={labelClassName}
                showMarker={showMarker}
                showValue={showValue}
                valueClassName={valueClassName}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

ChartLegend.displayName = "ChartLegend";

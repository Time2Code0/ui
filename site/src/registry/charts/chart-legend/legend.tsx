"use client";

import type { ReactElement, ReactNode } from "react";

import { createContext, isValidElement, use, useState } from "react";

// oxlint-disable-next-line outtrue/wrapped-libraries -- the bars use the color of their series, which the Progress component does not offer
import { Progress } from "@base-ui/react/progress";
import { cn } from "cn";

import { intFmt } from "../chart-utils/formatters";

export interface LegendProps {
  /**
   * Children - should contain a single LegendItem that will be mapped for each item
   */
  children: ReactElement;
  /** Container class name */
  className?: string;
  /** Controlled hover state */
  hoveredIndex?: number | null;
  /** Legend items data */
  items: LegendItemData[];
  /** Hover state change callback */
  onHoverChange?: (index: number | null) => void;
  /** Title shown above the legend */
  title?: string;
  /** Title class name @default "text-sm font-semibold" */
  titleClassName?: string;
}

const LegendContext = createContext<LegendContextValue | null>(null);

export function LegendProvider({
  children,
  value,
}: {
  children: React.ReactNode;
  value: LegendContextValue;
}) {
  return (
    <LegendContext.Provider value={value}>{children}</LegendContext.Provider>
  );
}

const LegendItemContext = createContext<LegendItemContextValue | null>(null);

export function LegendItemProvider({
  children,
  value,
}: {
  children: React.ReactNode;
  value: LegendItemContextValue;
}) {
  return (
    <LegendItemContext.Provider value={value}>
      {children}
    </LegendItemContext.Provider>
  );
}

export function Legend({
  items,
  hoveredIndex: controlledHoveredIndex,
  onHoverChange,
  title,
  titleClassName = "text-sm font-semibold",
  className = "",
  children,
}: LegendProps) {
  const [internalHoveredIndex, setInternalHoveredIndex] = useState<
    number | null
  >(null);

  const isControlled = controlledHoveredIndex !== undefined;

  const hoveredIndex = isControlled
    ? controlledHoveredIndex
    : internalHoveredIndex;

  const setHoveredIndex = (index: number | null) => {
    if (isControlled) {
      onHoverChange?.(index);
    } else {
      setInternalHoveredIndex(index);
    }
  };

  const contextValue = {
    hoveredIndex,
    items,
    setHoveredIndex,
  };

  return (
    <LegendProvider value={contextValue}>
      <div
        className={cn("flex flex-col gap-2", className)}
        data-slot="chart-legend"
      >
        {title !== undefined && title !== "" && (
          <h3 className={cn("mb-1 text-foreground", titleClassName)}>
            {title}
          </h3>
        )}
        {items.map((item, index) => {
          const isHovered = hoveredIndex === index;
          const isFaded = hoveredIndex !== null && hoveredIndex !== index;

          const percentage =
            item.maxValue !== undefined && item.maxValue !== 0
              ? (item.value / item.maxValue) * 100
              : 0;

          const itemContext = {
            index,
            isFaded,
            isHovered,
            item,
            percentage,
          };

          if (isValidElement(children)) {
            return (
              <LegendItemProvider key={item.label} value={itemContext}>
                {children}
              </LegendItemProvider>
            );
          }

          return null;
        })}
      </div>
    </LegendProvider>
  );
}

Legend.displayName = "Legend";

export const legendCssVars = {
  background: "var(--color-background)",
  foreground: "var(--color-foreground)",
  muted: "var(--color-accent)",
  mutedForeground: "var(--color-foreground-muted)",
  track: "color-mix(in oklab, var(--color-foreground) 10%, transparent)",
};

export interface LegendItemData {
  /** Item color */
  color: string;
  /** Display label */
  label: string;
  /** Maximum value (for progress/percentage calculation) */
  maxValue?: number;
  /** Current value */
  value: number;
}

export interface LegendContextValue {
  /** Currently hovered index */
  hoveredIndex: number | null;
  /** All legend items */
  items: LegendItemData[];
  /** Set hovered index */
  setHoveredIndex: (index: number | null) => void;
}

export interface LegendItemContextValue {
  /** Index of this item */
  index: number;
  /** Whether this item is faded (another item is hovered) */
  isFaded: boolean;
  /** Whether this item is hovered */
  isHovered: boolean;
  /** The current item data */
  item: LegendItemData;
  /** Percentage value (value / maxValue * 100) */
  percentage: number;
}

export function useLegend() {
  const context = use(LegendContext);

  if (!context) {
    throw new Error("useLegend must be used within a <Legend> component.");
  }

  return context;
}

export function useLegendItem() {
  const context = use(LegendItemContext);

  if (!context) {
    throw new Error(
      "useLegendItem must be used within a <LegendItem> component."
    );
  }

  return context;
}

export interface LegendItemProps {
  /**
   * Children components (LegendMarker, LegendLabel, LegendValue, LegendProgress)
   */
  children: ReactNode;
  /** Container class name */
  className?: string;
}

export function LegendItem({ className = "", children }: LegendItemProps) {
  const { setHoveredIndex } = useLegend();
  const { index, isHovered } = useLegendItem();

  return (
    <div
      className={cn(
        "cursor-pointer rounded-lg px-2 py-1.5 transition-all duration-150 ease-out",
        isHovered && "bg-accent",
        className
      )}
      data-hovered={isHovered ? "" : undefined}
      onMouseEnter={() => {
        setHoveredIndex(index);
      }}
      onMouseLeave={() => {
        setHoveredIndex(null);
      }}
    >
      {children}
    </div>
  );
}

LegendItem.displayName = "LegendItem";

export interface LegendLabelProps {
  /** Label class name. @default "text-sm font-medium" */
  className?: string;
}

export function LegendLabel({
  className = "text-sm font-medium",
}: LegendLabelProps) {
  const { item } = useLegendItem();

  return <span className={cn("text-foreground", className)}>{item.label}</span>;
}

LegendLabel.displayName = "LegendLabel";

export interface LegendMarkerProps {
  /** Marker size class. @default "h-2.5 w-2.5" */
  className?: string;
}

export function LegendMarker({ className = "h-2.5 w-2.5" }: LegendMarkerProps) {
  const { item } = useLegendItem();

  const colorStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-background-color": item.color,
  };

  return (
    <div
      className={cn(
        "shrink-0 rounded-full bg-(--chart-background-color)",
        className
      )}
      style={colorStyle}
    />
  );
}

LegendMarker.displayName = "LegendMarker";

export interface LegendValueProps {
  /** Value class name. @default "text-sm tabular-nums" */
  className?: string;
  /** Format function for percentage. @default (p) => `${p.toFixed(0)}%` */
  formatPercentage?: (percentage: number) => string;
  /**
   * Format function for the value. Defaults to integer locale formatting.
   * @default (value) => value.toLocaleString()
   */
  formatValue?: (value: number) => string;
  /** Percentage class name. @default "text-xs tabular-nums" */
  percentageClassName?: string;
  /** Show percentage alongside value. @default false */
  showPercentage?: boolean;
}

const formatWholePercentage = (p: number) => `${p.toFixed(0)}%`;

export function LegendValue({
  className = "text-sm tabular-nums",
  showPercentage = false,
  percentageClassName = "text-xs tabular-nums",
  formatValue = intFmt,
  formatPercentage = formatWholePercentage,
}: LegendValueProps) {
  const { item, percentage } = useLegendItem();

  return (
    <span
      className={cn("flex items-center gap-2 text-foreground-muted", className)}
    >
      <span>{formatValue(item.value)}</span>
      {showPercentage && item.maxValue !== undefined && item.maxValue !== 0 && (
        <span className={percentageClassName}>
          {formatPercentage(percentage)}
        </span>
      )}
    </span>
  );
}

LegendValue.displayName = "LegendValue";

export interface LegendProgressProps {
  /** Track height. @default "h-1.5" */
  height?: string;
  /** Indicator class name */
  indicatorClassName?: string;
  /** Track class name */
  trackClassName?: string;
}

export function LegendProgress({
  trackClassName = "",
  indicatorClassName = "",
  height = "h-1.5",
}: LegendProgressProps) {
  const { item } = useLegendItem();

  if (item.maxValue === undefined || item.maxValue === 0) {
    return null;
  }

  const colorStyle2: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-background-color": item.color,
  };

  return (
    <Progress.Root max={item.maxValue} value={item.value}>
      <Progress.Track
        className={cn(
          "w-full overflow-hidden rounded-full bg-foreground/10",
          height,
          trackClassName
        )}
      >
        <Progress.Indicator
          className={cn(
            "h-full rounded-full bg-(--chart-background-color) transition-all duration-500",
            indicatorClassName
          )}
          style={colorStyle2}
        />
      </Progress.Track>
    </Progress.Root>
  );
}

LegendProgress.displayName = "LegendProgress";

"use client";

import type { ReactNode } from "react";
import type { ChartDatum } from "../chart-utils/chart-data";
import type { ChartBrushSelection } from "./chart-brush";

import { memo, useCallback, useMemo, useState } from "react";

import { cn } from "cn";

import { toDate } from "../chart-utils/chart-data";
import { resolveBrushTrackXExtent } from "../time-series-data/time-series-data";

export interface ChartBrushLayoutState {
  /** Current brush window */
  brushSelection: ChartBrushSelection | null;
  /** Pass to `ChartBrush` `onSelectionChange` */
  onBrushSelectionChange: (selection: ChartBrushSelection | null) => void;
  /** Visible x-range for the main chart */
  xDomain: [Date, Date] | undefined;
  /** Full dataset length for x-scale padding */
  xDomainSlotCount: number | undefined;
}

export interface ChartBrushLayoutProps {
  /** Mini chart + brush handles rendered below the main chart when `enabled`. */
  brushStrip?: (layout: ChartBrushLayoutState) => ReactNode;
  /** Main chart render function */
  children: (layout: ChartBrushLayoutState) => ReactNode;
  /** Wrapper class name */
  className?: string;
  /** Full dataset backing the brush strip and main chart. */
  data: ChartDatum[];
  /** When false, children render without brush zoom state. */
  enabled: boolean;
  /** When true, the main chart area hugs content instead of growing to fill space. */
  fitMainContent?: boolean;
  /** Fixed height of the brush strip in pixels. */
  height: number;
  /** Key in data for x-axis values @default "date" */
  xDataKey?: string;
  /** Extends the brush track max beyond the last data row (e.g. projection horizon). */
  xExtentMax?: Date;
}

function createXAccessor(xDataKey: string) {
  return (d: ChartDatum) => toDate(d[xDataKey]);
}

export const ChartBrushLayout = memo(
  ({
    data,
    xDataKey = "date",
    xExtentMax,
    enabled,
    height,
    fitMainContent = false,
    className,
    children,
    brushStrip,
  }: ChartBrushLayoutProps) => {
    const xAccessor = useMemo(() => createXAccessor(xDataKey), [xDataKey]);

    const fullExtent = useMemo(
      () => resolveBrushTrackXExtent(data, xAccessor, xExtentMax),
      [data, xAccessor, xExtentMax]
    );

    const fullSelection = useMemo<ChartBrushSelection | null>(
      () => fullExtent && { end: fullExtent[1], start: fullExtent[0] },
      [fullExtent]
    );

    const [userSelection, setUserSelection] = useState<{
      base: ChartBrushSelection | null;
      selection: ChartBrushSelection;
    } | null>(null);

    const brushSelection =
      userSelection?.base === fullSelection
        ? userSelection.selection
        : fullSelection;

    const handleBrushSelectionChange = useCallback(
      (selection: ChartBrushSelection | null) => {
        setUserSelection(selection && { base: fullSelection, selection });
      },
      [fullSelection]
    );

    const layoutState = useMemo<ChartBrushLayoutState>(
      () => ({
        brushSelection,
        onBrushSelectionChange: handleBrushSelectionChange,
        xDomain:
          enabled && brushSelection
            ? ([brushSelection.start, brushSelection.end] satisfies [
                Date,
                Date,
              ])
            : undefined,
        xDomainSlotCount: enabled ? data.length : undefined,
      }),
      [brushSelection, data.length, enabled, handleBrushSelectionChange]
    );

    const sizeStyle: React.CSSProperties &
      Record<`--${string}`, string | number> = {
      "--chart-height": `${height}px`,
    };

    return (
      <div
        className={cn(
          "flex size-full min-h-0 min-w-0 flex-col",
          fitMainContent ? "justify-start gap-1" : "gap-3",
          className
        )}
      >
        <div
          className={cn(
            "min-h-0 min-w-0",
            fitMainContent ? "shrink-0" : "flex-1"
          )}
        >
          {children(layoutState)}
        </div>
        {enabled && brushStrip ? (
          <div
            className="h-(--chart-height) min-h-0 shrink-0"
            style={sizeStyle}
          >
            {brushStrip(layoutState)}
          </div>
        ) : null}
      </div>
    );
  }
);

ChartBrushLayout.displayName = "ChartBrushLayout";

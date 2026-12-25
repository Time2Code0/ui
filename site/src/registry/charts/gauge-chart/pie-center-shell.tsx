"use client";

import type { PieCenterProps } from "../pie-chart/pie-center";
import type {
  PieArcData,
  PieContextValue,
  PieData,
} from "../pie-chart/pie-context";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { pie as d3Pie } from "d3-shape";

import { PieCenter } from "../pie-chart/pie-center";
import { defaultPieColors, PieProvider } from "../pie-chart/pie-context";

const SHELL_HOVER_OFFSET = 10;

export type PieCenterShellProps = Omit<PieCenterProps, "children"> & {
  /** Value shown with NumberFlow (same role as pie total when not hovering) */
  centerValue: number;
  /** Square reference size for pie context (matches `PieChart` `size`) */
  contextSize: number;
  /** Inner radius in px — must be > 0 so `PieCenter` renders */
  innerRadiusPx: number;
  /**
   * When true (default), the first paint uses `0` then updates to `centerValue`
   * on the next frame so NumberFlow can run an entrance transition. Subsequent
   * `centerValue` updates animate as usual.
   */
  animateEntrance?: boolean;
};

/**
 * Renders {@link PieCenter} with a minimal {@link PieProvider} so you can reuse
 * the same center layout as a donut pie without mounting slices or a full {@link PieChart}.
 */
export function PieCenterShell({
  centerValue,
  contextSize,
  innerRadiusPx,
  animateEntrance = true,
  ...pieCenterProps
}: PieCenterShellProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [introValue, setIntroValue] = useState<number | null>(null);

  useEffect(() => {
    let frame = 0;

    if (animateEntrance) {
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          setIntroValue(centerValue);
        });
      });
    }

    return () => {
      cancelAnimationFrame(frame);
      setIntroValue(null);
    };
  }, [animateEntrance, centerValue]);

  let flowTotal = centerValue;

  if (animateEntrance && introValue !== centerValue) {
    flowTotal = 0;
  }

  const data: PieData[] = useMemo(
    () => [{ label: "_pieCenterShell", value: Math.max(flowTotal, 0) }],
    [flowTotal]
  );

  const totalValue = flowTotal;

  const arcs = useMemo(() => {
    const v = data[0]?.value ?? 0;

    if (v > 0) {
      const pieGenerator = d3Pie<PieData>()
        .value((d) => d.value)
        .startAngle(-Math.PI / 2)
        .endAngle((3 * Math.PI) / 2)
        .padAngle(0)
        .sortValues(null);

      const computed = pieGenerator(data);

      return computed.map<PieArcData>((arc, index) => ({
        data: arc.data,
        endAngle: arc.endAngle,
        index,
        padAngle: arc.padAngle,
        startAngle: arc.startAngle,
        value: arc.value,
      }));
    }

    const [d0] = data;

    if (!d0) {
      return [];
    }

    return [
      {
        data: d0,
        endAngle: (3 * Math.PI) / 2,
        index: 0,
        padAngle: 0,
        startAngle: -Math.PI / 2,
        value: 0,
      },
    ];
  }, [data]);

  const getColor = useCallback(
    (index: number) =>
      defaultPieColors[index % defaultPieColors.length] ?? defaultPieColors[0],
    []
  );

  const getFill = useCallback(
    (index: number) => {
      const item = data[index];

      if (item?.fill !== undefined && item.fill !== "") {
        return item.fill;
      }

      return getColor(index);
    },
    [data, getColor]
  );

  const center = contextSize / 2;
  const outerRadius = center - SHELL_HOVER_OFFSET;

  const contextValue: PieContextValue = useMemo(
    () => ({
      animationKey: 0,
      arcs,
      center,
      containerRef,
      cornerRadius: 0,
      data,
      enterStaggerScale: 1,
      geometryScrubbing: false,
      getColor,
      getFill,
      hoveredIndex: null,
      hoverOffset: SHELL_HOVER_OFFSET,
      innerRadius: innerRadiusPx,
      isLoaded: true,
      outerRadius,
      padAngle: 0,
      scrubSlicePaths: null,
      // oxlint-disable-next-line eslint/no-empty-function -- a gauge has no slices to hover
      setHoveredIndex: () => {},
      size: contextSize,
      totalValue,
    }),
    [
      data,
      arcs,
      contextSize,
      center,
      outerRadius,
      innerRadiusPx,
      totalValue,
      getColor,
      getFill,
    ]
  );

  return (
    <PieProvider value={contextValue}>
      <PieCenter {...pieCenterProps} />
    </PieProvider>
  );
}

PieCenterShell.displayName = "PieCenterShell";

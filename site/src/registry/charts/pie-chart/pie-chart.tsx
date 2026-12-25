"use client";

import type { Transition } from "motion/react";
import type { ReactElement, ReactNode } from "react";
import type { PieArcData, PieContextValue, PieData } from "./pie-context";

import {
  isValidElement,
  memo,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";

import { cn } from "cn";
import { pie as d3Pie } from "d3-shape";

import { arcPath } from "../chart-utils/arc-path";
import {
  getChartChildName,
  isChartDefComponent,
  toChildList,
} from "../chart-utils/chart-children";
import { ParentSize } from "../chart-utils/parent-size";
import { useRevealReplay } from "../chart-utils/use-reveal-replay";
import { defaultPieColors, PieProvider } from "./pie-context";

/** Default hover offset in pixels */
export const DEFAULT_HOVER_OFFSET = 10;

export interface PieChartProps {
  /** Child components (PieSlice, PieCenter, patterns, gradients, etc.) */
  children: ReactNode;
  /** Additional class name for the container */
  className?: string;
  /** Corner radius for rounded slice edges. @default 0 */
  cornerRadius?: number;
  /** Data array - each item represents a slice */
  data: PieData[];
  /** End angle in radians (full circle from top by default). @default (3 * Math.PI) / 2 */
  endAngle?: number;
  /** Scales slice stagger delays (1 = default). */
  enterStaggerScale?: number;
  /** Framer Motion transition for slice enter animation */
  enterTransition?: Transition;
  geometryScrubbing?: boolean;
  /** Controlled hover state - index of hovered slice */
  hoveredIndex?: number | null;
  /**
   * Hover offset in pixels for slice hover effects.
   * This also determines the padding around the chart to prevent clipping.
   * @default 10
   */
  hoverOffset?: number;
  /** Inner radius for donut charts (`0` = solid pie). @default 0 */
  innerRadius?: number;
  /** Callback when hover state changes */
  onHoverChange?: (index: number | null) => void;
  /** Padding angle between slices in radians. @default 0 */
  padAngle?: number;
  /** Chart size in pixels. If not provided, uses parent container size */
  size?: number;
  /** Start angle in radians (top by default). @default -Math.PI / 2 */
  startAngle?: number;
}

interface PieChartInnerProps {
  children: ReactNode;
  containerRef: React.RefObject<HTMLDivElement | null>;
  cornerRadius: number;
  data: PieData[];
  endAngle: number;
  enterStaggerScale: number;
  enterTransition?: Transition;
  geometryScrubbing: boolean;
  height: number;
  hoveredIndexProp?: number | null;
  hoverOffset: number;
  innerRadius: number;
  onHoverChange?: (index: number | null) => void;
  padAngle: number;
  startAngle: number;
  width: number;
}

function isPieCenter(child: ReactNode) {
  return isValidElement(child) && getChartChildName(child) === "PieCenter";
}

function pieChartCorePropsEqual(
  prev: PieChartInnerProps,
  next: PieChartInnerProps
) {
  return (
    prev.width === next.width &&
    prev.height === next.height &&
    prev.data === next.data &&
    prev.innerRadius === next.innerRadius &&
    prev.padAngle === next.padAngle &&
    prev.cornerRadius === next.cornerRadius &&
    prev.startAngle === next.startAngle &&
    prev.endAngle === next.endAngle &&
    prev.hoverOffset === next.hoverOffset &&
    prev.hoveredIndexProp === next.hoveredIndexProp &&
    prev.onHoverChange === next.onHoverChange &&
    prev.enterTransition === next.enterTransition &&
    prev.enterStaggerScale === next.enterStaggerScale &&
    prev.geometryScrubbing === next.geometryScrubbing &&
    prev.children === next.children
  );
}

const PieChartCore = memo(
  ({
    width,
    height,
    data,
    innerRadius: innerRadiusProp,
    padAngle,
    cornerRadius,
    startAngle,
    endAngle,
    hoverOffset,
    children,
    containerRef,
    hoveredIndexProp,
    onHoverChange,
    enterTransition,
    enterStaggerScale,
    geometryScrubbing,
  }: PieChartInnerProps) => {
    const [internalHoveredIndex, setInternalHoveredIndex] = useState<
      number | null
    >(null);

    const { isLoaded } = useRevealReplay({
      delayMs: 100,
      hold: geometryScrubbing,
      replayKey: [enterTransition, enterStaggerScale, geometryScrubbing],
    });

    const isControlled = hoveredIndexProp !== undefined;
    const hoveredIndex = isControlled ? hoveredIndexProp : internalHoveredIndex;

    const setHoveredIndex = useCallback(
      (index: number | null) => {
        if (isControlled) {
          onHoverChange?.(index);
        } else {
          setInternalHoveredIndex(index);
        }
      },
      [isControlled, onHoverChange]
    );

    const size = Math.min(width, height);
    const center = size / 2;

    const padding = hoverOffset;
    const outerRadius = center - padding;
    const innerRadius = innerRadiusProp;

    const totalValue = useMemo(
      () => data.reduce((sum, d) => sum + d.value, 0),
      [data]
    );

    const getColor = useCallback(
      (index: number) => {
        const item = data[index];

        if (item?.color !== undefined && item.color !== "") {
          return item.color;
        }

        return (
          defaultPieColors[index % defaultPieColors.length] ??
          defaultPieColors[0]
        );
      },
      [data]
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

    const arcs = useMemo(() => {
      const pieGenerator = d3Pie<PieData>()
        .value((d) => d.value)
        .startAngle(startAngle)
        .endAngle(endAngle)
        .padAngle(padAngle)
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
    }, [data, startAngle, endAngle, padAngle]);

    const scrubSlicePaths = useMemo(() => {
      if (!geometryScrubbing) {
        return null;
      }

      return arcs.map((arc) =>
        arcPath(
          innerRadius,
          outerRadius,
          arc.startAngle,
          arc.endAngle,
          cornerRadius,
          arc.padAngle
        )
      );
    }, [geometryScrubbing, arcs, innerRadius, outerRadius, cornerRadius]);

    const effectiveIsLoaded = geometryScrubbing || isLoaded;

    const { svgChildren, centerChildren, defsChildren } = useMemo(() => {
      const svgNodes: ReactNode[] = [];
      const centerNodes: ReactNode[] = [];
      const defsNodes: ReactElement[] = [];

      for (const child of toChildList(children)) {
        if (!isValidElement(child)) {
          svgNodes.push(child);

          continue;
        }

        if (isPieCenter(child)) {
          centerNodes.push(child);
        } else if (isChartDefComponent(child)) {
          defsNodes.push(child);
        } else if (
          !geometryScrubbing ||
          getChartChildName(child) !== "PieSlice"
        ) {
          svgNodes.push(child);
        }
      }

      return {
        centerChildren: centerNodes,
        defsChildren: defsNodes,
        svgChildren: svgNodes,
      };
    }, [children, geometryScrubbing]);

    const scrubSliceFills = useMemo(() => {
      if (!(geometryScrubbing && scrubSlicePaths)) {
        return null;
      }

      return scrubSlicePaths.map((_, index) => getFill(index));
    }, [geometryScrubbing, scrubSlicePaths, getFill]);

    const contextValue: PieContextValue = {
      animationKey: 0,
      arcs,
      center,
      containerRef,
      cornerRadius,
      data,
      enterStaggerScale,
      enterTransition,
      geometryScrubbing,
      getColor,
      getFill,
      hoveredIndex,
      hoverOffset,
      innerRadius,
      isLoaded: effectiveIsLoaded,
      outerRadius,
      padAngle,
      scrubSlicePaths,
      setHoveredIndex,
      size,
      totalValue,
    };

    // WARNING: stack HTML over the SVG with grid; Safari misplaces positioned content inside `foreignObject`.
    const sizeStyle: React.CSSProperties &
      Record<`--${string}`, string | number> = {
      "--chart-height": `${size}px`,
      "--chart-width": `${size}px`,
    };

    return (
      <PieProvider value={contextValue}>
        <div
          className="grid h-(--chart-height) w-(--chart-width) grid-cols-[1fr] grid-rows-[1fr]"
          style={sizeStyle}
        >
          <svg
            aria-hidden="true"
            height={size}
            className="col-start-1 row-start-1 overflow-visible contain-layout contain-style"
            width={size}
          >
            {defsChildren.length > 0 && <defs>{defsChildren}</defs>}

            <g transform={`translate(${center}, ${center})`}>
              {scrubSlicePaths && scrubSliceFills
                ? scrubSlicePaths.map((d, index) =>
                    d ? (
                      <path
                        d={d}
                        fill={scrubSliceFills[index]}
                        key={data[index]?.label ?? index}
                        pointerEvents="none"
                      />
                    ) : null
                  )
                : null}
              {svgChildren}
            </g>
          </svg>

          {centerChildren.length > 0 && (
            <div className="pointer-events-none col-start-1 row-start-1 flex items-center justify-center">
              {centerChildren}
            </div>
          )}
        </div>
      </PieProvider>
    );
  },
  pieChartCorePropsEqual
);

PieChartCore.displayName = "PieChartCore";

function PieChartInner(props: PieChartInnerProps) {
  const size = Math.min(props.width, props.height);

  if (size < 10) {
    return null;
  }

  return <PieChartCore {...props} />;
}

const DEFAULT_START_ANGLE = -Math.PI / 2;
const DEFAULT_END_ANGLE = (3 * Math.PI) / 2;

export function PieChart({
  data,
  size: fixedSize,
  innerRadius = 0,
  padAngle = 0,
  cornerRadius = 0,
  startAngle = DEFAULT_START_ANGLE,
  endAngle = DEFAULT_END_ANGLE,
  className = "",
  hoveredIndex,
  onHoverChange,
  hoverOffset = DEFAULT_HOVER_OFFSET,
  enterTransition,
  enterStaggerScale = 1,
  geometryScrubbing = false,
  children,
}: PieChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  if (fixedSize !== undefined && fixedSize !== 0) {
    const sizeStyle2: React.CSSProperties &
      Record<`--${string}`, string | number> = {
      "--chart-height": `${fixedSize}px`,
      "--chart-width": `${fixedSize}px`,
    };

    return (
      <div
        className={cn(
          "relative flex h-(--chart-height) w-(--chart-width) items-center justify-center",
          className
        )}
        ref={containerRef}
        style={sizeStyle2}
      >
        <PieChartInner
          containerRef={containerRef}
          cornerRadius={cornerRadius}
          data={data}
          endAngle={endAngle}
          enterStaggerScale={enterStaggerScale}
          enterTransition={enterTransition}
          geometryScrubbing={geometryScrubbing}
          height={fixedSize}
          hoveredIndexProp={hoveredIndex}
          hoverOffset={hoverOffset}
          innerRadius={innerRadius}
          onHoverChange={onHoverChange}
          padAngle={padAngle}
          startAngle={startAngle}
          width={fixedSize}
        >
          {children}
        </PieChartInner>
      </div>
    );
  }

  return (
    <div
      className={cn("relative aspect-square w-full", className)}
      ref={containerRef}
    >
      <ParentSize debounceTime={10}>
        {({ width, height }) => (
          <PieChartInner
            containerRef={containerRef}
            cornerRadius={cornerRadius}
            data={data}
            endAngle={endAngle}
            enterStaggerScale={enterStaggerScale}
            enterTransition={enterTransition}
            geometryScrubbing={geometryScrubbing}
            height={height}
            hoveredIndexProp={hoveredIndex}
            hoverOffset={hoverOffset}
            innerRadius={innerRadius}
            onHoverChange={onHoverChange}
            padAngle={padAngle}
            startAngle={startAngle}
            width={width}
          >
            {children}
          </PieChartInner>
        )}
      </ParentSize>
    </div>
  );
}

PieChart.displayName = "PieChart";

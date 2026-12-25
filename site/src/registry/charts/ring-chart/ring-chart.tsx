"use client";

import type { Transition } from "motion/react";
import type { ReactNode } from "react";
import type { RingContextValue, RingData } from "./ring-context";

import {
  isValidElement,
  memo,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";

import { cn } from "cn";

import { arcPath } from "../chart-utils/arc-path";
import { getChartChildName, toChildList } from "../chart-utils/chart-children";
import { ParentSize } from "../chart-utils/parent-size";
import { useRevealReplay } from "../chart-utils/use-reveal-replay";
import { defaultRingColors, ringCssVars, RingProvider } from "./ring-context";

export interface RingChartProps {
  /** Animation duration in milliseconds. @default 1100 */
  animationDuration?: number;
  /** Inner radius of the innermost ring. @default 60 */
  baseInnerRadius?: number;
  /** Child components (Ring, RingCenter, etc.) */
  children: ReactNode;
  /** Additional class name for the container */
  className?: string;
  /** Data array - each item represents a ring */
  data: RingData[];
  /** End angle in radians (full circle by default). @default (3 * Math.PI) / 2 */
  endAngle?: number;
  /** Scales ring stagger delays (1 = default). */
  enterStaggerScale?: number;
  /** Framer Motion transition for ring enter animation */
  enterTransition?: Transition;
  geometryScrubbing?: boolean;
  /** Controlled hover state - index of hovered ring */
  hoveredIndex?: number | null;
  /** Callback when hover state changes */
  onHoverChange?: (index: number | null) => void;
  /** Gap between rings. @default 6 */
  ringGap?: number;
  /** Chart size in pixels. If not provided, uses parent container size */
  size?: number;
  /** Start angle in radians (top by default). @default -Math.PI / 2 */
  startAngle?: number;
  /** Stroke width of each ring. @default 12 */
  strokeWidth?: number;
}

interface RingChartInnerProps {
  baseInnerRadius: number;
  children: ReactNode;
  containerRef: React.RefObject<HTMLDivElement | null>;
  data: RingData[];
  endAngle: number;
  enterStaggerScale: number;
  enterTransition?: Transition;
  geometryScrubbing: boolean;
  height: number;
  hoveredIndexProp?: number | null;
  onHoverChange?: (index: number | null) => void;
  ringGap: number;
  startAngle: number;
  strokeWidth: number;
  width: number;
}

function isRing(child: ReactNode) {
  return isValidElement(child) && getChartChildName(child) === "Ring";
}

function isRingCenter(child: ReactNode) {
  return isValidElement(child) && getChartChildName(child) === "RingCenter";
}

function ringChartCorePropsEqual(
  prev: RingChartInnerProps,
  next: RingChartInnerProps
) {
  return (
    prev.width === next.width &&
    prev.height === next.height &&
    prev.data === next.data &&
    prev.strokeWidth === next.strokeWidth &&
    prev.ringGap === next.ringGap &&
    prev.baseInnerRadius === next.baseInnerRadius &&
    prev.hoveredIndexProp === next.hoveredIndexProp &&
    prev.onHoverChange === next.onHoverChange &&
    prev.startAngle === next.startAngle &&
    prev.endAngle === next.endAngle &&
    prev.enterTransition === next.enterTransition &&
    prev.enterStaggerScale === next.enterStaggerScale &&
    prev.geometryScrubbing === next.geometryScrubbing &&
    prev.children === next.children
  );
}

const RingChartCore = memo(
  ({
    width,
    height,
    data,
    strokeWidth: strokeWidthProp,
    ringGap: ringGapProp,
    baseInnerRadius: baseInnerRadiusProp,
    children,
    containerRef,
    hoveredIndexProp,
    onHoverChange,
    startAngle,
    endAngle,
    enterTransition,
    enterStaggerScale,
    geometryScrubbing,
  }: RingChartInnerProps) => {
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

    const ringCount = data.length;
    const padding = 8;
    const availableRadius = center - padding;

    const designOuterRadius =
      baseInnerRadiusProp +
      (ringCount - 1) * (strokeWidthProp + ringGapProp) +
      strokeWidthProp;

    const scale = Math.min(1, availableRadius / designOuterRadius);

    const strokeWidth = strokeWidthProp * scale;
    const ringGap = ringGapProp * scale;
    const baseInnerRadius = baseInnerRadiusProp * scale;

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
          defaultRingColors[index % defaultRingColors.length] ??
          defaultRingColors[0]
        );
      },
      [data]
    );

    const getRingRadii = useCallback(
      (index: number) => {
        const innerRadius = baseInnerRadius + index * (strokeWidth + ringGap);
        const outerRadius = innerRadius + strokeWidth;

        return { innerRadius, outerRadius };
      },
      [baseInnerRadius, strokeWidth, ringGap]
    );

    const arcRange = endAngle - startAngle;

    const scrubRingLayers = useMemo(() => {
      if (!geometryScrubbing) {
        return null;
      }

      return data.map((ringData, index) => {
        const { innerRadius, outerRadius } = getRingRadii(index);
        const cornerRadius = (outerRadius - innerRadius) / 2;
        const progress = ringData.value / ringData.maxValue;
        const progressEndAngle = startAngle + arcRange * progress;

        return {
          bgPath: arcPath(
            innerRadius,
            outerRadius,
            startAngle,
            endAngle,
            cornerRadius
          ),
          color: getColor(index),
          progressPath:
            progressEndAngle <= startAngle + 0.01
              ? ""
              : arcPath(
                  innerRadius,
                  outerRadius,
                  startAngle,
                  progressEndAngle,
                  cornerRadius
                ),
        };
      });
    }, [
      geometryScrubbing,
      data,
      getRingRadii,
      getColor,
      startAngle,
      endAngle,
      arcRange,
    ]);

    const effectiveIsLoaded = geometryScrubbing || isLoaded;

    const { svgChildren, centerChildren } = useMemo(() => {
      const svgNodes: ReactNode[] = [];
      const centerNodes: ReactNode[] = [];

      for (const child of toChildList(children)) {
        if (isRingCenter(child)) {
          centerNodes.push(child);
        } else if (!(geometryScrubbing && isRing(child))) {
          svgNodes.push(child);
        }
      }

      return { centerChildren: centerNodes, svgChildren: svgNodes };
    }, [children, geometryScrubbing]);

    const contextValue: RingContextValue = {
      animationKey: 0,
      baseInnerRadius,
      center,
      containerRef,
      data,
      endAngle,
      enterStaggerScale,
      enterTransition,
      geometryScrubbing,
      getColor,
      getRingRadii,
      hoveredIndex,
      isLoaded: effectiveIsLoaded,
      ringGap,
      setHoveredIndex,
      size,
      startAngle,
      strokeWidth,
      totalValue,
    };

    // WARNING: stack HTML over the SVG with grid; Safari misplaces positioned content inside `foreignObject`.
    const sizeStyle: React.CSSProperties &
      Record<`--${string}`, string | number> = {
      "--chart-height": `${size}px`,
      "--chart-width": `${size}px`,
    };

    return (
      <RingProvider value={contextValue}>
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
            <g transform={`translate(${center}, ${center})`}>
              {scrubRingLayers
                ? scrubRingLayers.map((layer, index) => (
                    <g key={data[index]?.label ?? index}>
                      <path
                        d={layer.bgPath}
                        fill={ringCssVars.ringBackground}
                      />
                      {layer.progressPath ? (
                        <path d={layer.progressPath} fill={layer.color} />
                      ) : null}
                    </g>
                  ))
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
      </RingProvider>
    );
  },
  ringChartCorePropsEqual
);

RingChartCore.displayName = "RingChartCore";

function RingChartInner(props: RingChartInnerProps) {
  const size = Math.min(props.width, props.height);

  if (size < 10) {
    return null;
  }

  return <RingChartCore {...props} />;
}

const DEFAULT_START_ANGLE = -Math.PI / 2;
const DEFAULT_END_ANGLE = (3 * Math.PI) / 2;

export function RingChart({
  data,
  size: fixedSize,
  strokeWidth = 12,
  ringGap = 6,
  baseInnerRadius = 60,
  className = "",
  hoveredIndex,
  onHoverChange,
  startAngle = DEFAULT_START_ANGLE,
  endAngle = DEFAULT_END_ANGLE,
  enterTransition,
  enterStaggerScale = 1,
  geometryScrubbing = false,
  children,
}: RingChartProps) {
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
        <RingChartInner
          baseInnerRadius={baseInnerRadius}
          containerRef={containerRef}
          data={data}
          endAngle={endAngle}
          enterStaggerScale={enterStaggerScale}
          enterTransition={enterTransition}
          geometryScrubbing={geometryScrubbing}
          height={fixedSize}
          hoveredIndexProp={hoveredIndex}
          onHoverChange={onHoverChange}
          ringGap={ringGap}
          startAngle={startAngle}
          strokeWidth={strokeWidth}
          width={fixedSize}
        >
          {children}
        </RingChartInner>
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
          <RingChartInner
            baseInnerRadius={baseInnerRadius}
            containerRef={containerRef}
            data={data}
            endAngle={endAngle}
            enterStaggerScale={enterStaggerScale}
            enterTransition={enterTransition}
            geometryScrubbing={geometryScrubbing}
            height={height}
            hoveredIndexProp={hoveredIndex}
            onHoverChange={onHoverChange}
            ringGap={ringGap}
            startAngle={startAngle}
            strokeWidth={strokeWidth}
            width={width}
          >
            {children}
          </RingChartInner>
        )}
      </ParentSize>
    </div>
  );
}

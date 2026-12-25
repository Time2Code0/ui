"use client";

import type { MotionValue } from "motion/react";
import type { CSSProperties, PointerEvent, ReactNode, RefObject } from "react";
import type {
  SparklineCurve,
  SparklineDataKey,
  SparklineLayout,
  SparklinePadding,
} from "./sparkline-geometry";

import {
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { cn } from "cn";
import {
  AnimatePresence,
  animate as animateValue,
  motion,
  useReducedMotion,
  useSpring,
} from "motion/react";

import { chartCssVars } from "../chart-core/chart-context";
import { DEFAULT_ANIMATION_EASING } from "../chart-utils/animation";
import {
  buildSparklineAreaPath,
  buildSparklineBarSegment,
  buildSparklineBarsPath,
  buildSparklineLinePath,
  computeSparklineDomain,
  computeSparklineLayout,
  describeSparkline,
  interpolateSparklineLayout,
  resolveSparklinePadding,
  resolveSparklineValues,
  sparklineBarWidth,
  sparklineIndexAtX,
} from "./sparkline-geometry";

export const DEFAULT_SPARKLINE_ANIMATION_DURATION_MS = 900;

/** Matches the main charts' data-change tween (`DEFAULT_Y_DOMAIN_TWEEN_MS`). */
export const DEFAULT_SPARKLINE_DATA_TRANSITION_MS = 500;

const DATA_TRANSITION_EASE = [0.85, 0, 0.15, 1] as const;

const HOVER_FADE_CLASS_NAME =
  // oxlint-disable-next-line shadcn/no-arbitrary-values -- the CSS keyword, Tailwind's own curve is a different one
  "transition-opacity duration-400 ease-[ease-in-out]";

const HIGHLIGHT_SPRING: SparklineSpringConfig = { damping: 28, stiffness: 180 };

const DEFAULT_SPARKLINE_HEIGHT = 32;

const REDUCED_MOTION_FADE_MS = 200;

export type SparklineCrosshair = "dashed" | "solid" | "gradient" | false;

export interface SparklineSpringConfig {
  damping: number;
  stiffness: number;
}

/**
 * Same feel as the main charts' tooltip crosshair (`tooltipSpring`). Inlined
 * so the sparkline install doesn't pull in the tooltip.
 */
export const DEFAULT_SPARKLINE_HOVER_SPRING: SparklineSpringConfig = {
  damping: 30,
  stiffness: 300,
};

export interface SparklineBaseProps<T> {
  /**
   * Play the enter animation on mount. Respects `prefers-reduced-motion`.
   * @default true
   */
  animate?: boolean;
  /** Enter duration in ms @default 900 */
  animationDuration?: number;
  /** Any CSS easing string. @default cubic-bezier(0.85, 0, 0.15, 1) */
  animationEasing?: string;
  /** Accessible summary. Generated from the data when omitted. */
  "aria-label"?: string;
  /** Additional class name for the SVG */
  className?: string;
  /** Series colour. @default var(--color-chart-1) */
  color?: string;
  /** Hover guide line. Set `false` to hide. @default "dashed" */
  crosshair?: SparklineCrosshair;
  /** Rows to plot */
  data: readonly T[];
  /** Field (or accessor) holding the numeric value. */
  dataKey: SparklineDataKey<T>;
  /**
   * Morph to new data instead of snapping, in ms. `0` snaps. Requires
   * `animate`; snaps under `prefers-reduced-motion`.
   * @default 500
   */
  dataTransitionDuration?: number;
  /** Show a dot on the hovered point. @default true */
  dot?: boolean;
  /** Height in px. Defaults to 32. @default 32 */
  height?: number;
  /** Controlled hovered index. Pass `null` for "not hovering". */
  hoverIndex?: number | null;
  /**
   * Spring the crosshair and dot between points, like the main charts'
   * tooltip. Snaps under `prefers-reduced-motion`.
   * @default true
   */
  hoverTransition?: boolean;
  /**
   * Disable pointer tracking entirely (no hover state, no listeners).
   * @default true
   */
  interactive?: boolean;
  /** Hover callback */
  onHoverChange?: (index: number | null, datum: T | null) => void;
  /** Inner padding so strokes and the hover dot are not clipped. @default 4 */
  padding?: number | Partial<SparklinePadding>;
  /**
   * Hover spring for the crosshair and dot. Defaults to the main charts'
   * tooltip spring (300 / 30); pass only what you want to change, e.g.
   * `{ damping: 40 }`. Higher stiffness = snappier; lower damping = bouncier.
   * @default { stiffness: 300, damping: 30 }
   */
  springConfig?: Partial<SparklineSpringConfig>;
  /** Inline SVG styles */
  style?: CSSProperties;
  /** Fixed width in px. Omit to fill the parent width. */
  width?: number;
  /** Override the value domain; `undefined` entries fall back to the data. */
  yDomain?: [number?, number?];
}

export interface LineSparklineProps<T> extends SparklineBaseProps<T> {
  /** Interpolation @default "monotone" */
  curve?: SparklineCurve;
  /** Keep a dot on the last point when not hovering. @default false */
  endDot?: boolean;
  /** Series opacity while hovering (with `showHighlight`). @default 0.5 */
  inactiveOpacity?: number;
  /**
   * On hover, fade the series and re-stroke the segment around the hovered
   * point at full strength — the main charts' highlight.
   * @default true
   */
  showHighlight?: boolean;
  /** Line width @default 1.5 */
  strokeWidth?: number;
}

export interface AreaSparklineProps<T> extends LineSparklineProps<T> {
  /** Fill style @default "gradient" */
  fill?: "gradient" | "solid";
  /** Opacity of the fill at its strongest point. @default 0.3 */
  fillOpacity?: number;
}

export interface BarSparklineProps<T> extends SparklineBaseProps<T> {
  /** Gap between bars in px. @default 2 */
  barGap?: number;
  /** Corner radius away from the baseline @default 1 */
  barRadius?: number;
  /** Opacity of non-hovered bars while hovering. @default 0.4 */
  inactiveOpacity?: number;
}

type SizeListener = (width: number) => void;

let sharedObserver: ResizeObserver | null = null;

const sizeListeners = new WeakMap<Element, SizeListener>();

function observeWidth(element: Element, listener: SizeListener) {
  sharedObserver ??= new ResizeObserver((entries) => {
    for (const entry of entries) {
      sizeListeners.get(entry.target)?.(entry.contentRect.width);
    }
  });
  sizeListeners.set(element, listener);
  sharedObserver.observe(element);

  return () => {
    sizeListeners.delete(element);
    sharedObserver?.unobserve(element);
  };
}

function useSparklineWidth(
  ref: RefObject<HTMLDivElement | null>,
  fixedWidth: number | undefined
) {
  const [measured, setMeasured] = useState(0);
  useEffect(() => {
    const element = ref.current;

    return fixedWidth === undefined && element
      ? observeWidth(element, (width) => {
          setMeasured(Math.round(width * 2) / 2);
        })
      : undefined;
  }, [ref, fixedWidth]);

  return fixedWidth ?? measured;
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

function useEnterAnimation(
  ref: RefObject<SVGGElement | null>,
  ready: boolean,
  options: {
    animate: boolean;
    duration: number;
    easing: string;
    keyframes: Keyframe[];
  }
) {
  const played = useRef(false);
  const { animate, duration, easing, keyframes } = options;
  useLayoutEffect(() => {
    const element = ref.current;

    if (!(ready && element) || played.current) {
      return;
    }

    played.current = true;

    if (!animate || duration <= 0 || !("animate" in element)) {
      return;
    }

    if (prefersReducedMotion()) {
      element.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: REDUCED_MOTION_FADE_MS,
        easing: "ease-out",
      });

      return;
    }

    element.animate(keyframes, { duration, easing });
  }, [ref, ready, animate, duration, easing, keyframes]);
}

function hasSameLayout(a: SparklineLayout, b: SparklineLayout) {
  if (a === b) {
    return true;
  }

  if (a.points.length !== b.points.length || a.baselineY !== b.baselineY) {
    return false;
  }

  return a.points.every((point, i) => {
    const other = b.points[i];

    return (
      other !== undefined && Object.is(point.y, other.y) && point.x === other.x
    );
  });
}

function useDataTransition(
  layout: SparklineLayout,
  width: number,
  duration: number,
  draw: (frame: SparklineLayout) => void
) {
  const displayed = useRef<SparklineLayout | null>(null);
  const prevWidth = useRef(width);
  const running = useRef(false);
  const drawRef = useRef(draw);
  useLayoutEffect(() => {
    drawRef.current = draw;
  });

  useLayoutEffect(() => {
    const from = displayed.current;
    const resized = prevWidth.current !== width;
    prevWidth.current = width;
    displayed.current = layout;

    const morph = (start: SparklineLayout) => {
      const frame = (t: number) => {
        displayed.current = interpolateSparklineLayout(start, layout, t);
        drawRef.current(displayed.current);
      };

      running.current = true;
      frame(0);

      const control = animateValue(0, 1, {
        duration: duration / 1000,
        ease: [...DATA_TRANSITION_EASE],
        onComplete: () => {
          running.current = false;
          displayed.current = layout;
          drawRef.current(layout);
        },
        onUpdate: frame,
      });

      return () => {
        control.stop();
      };
    };

    const start =
      from &&
      !hasSameLayout(from, layout) &&
      !resized &&
      duration > 0 &&
      !prefersReducedMotion()
        ? from
        : null;

    if (!start && running.current) {
      running.current = false;
      drawRef.current(layout);
    }

    return start ? morph(start) : undefined;
  }, [layout, width, duration]);
}

const wipeKeyframes: Keyframe[] = [
  { clipPath: "inset(0 100% 0 0)" },
  { clipPath: "inset(0 0% 0 0)" },
];

const drawKeyframes: Keyframe[] = [
  { strokeDashoffset: 1 },
  { strokeDashoffset: 0 },
];

function useHoverState<T>(
  data: readonly T[],
  hoverIndexProp: number | null | undefined,
  onHoverChange: SparklineBaseProps<T>["onHoverChange"]
) {
  const [internal, setInternal] = useState<number | null>(null);
  const controlled = hoverIndexProp !== undefined;
  const hoverIndex = controlled ? hoverIndexProp : internal;
  const current = useRef(hoverIndex);
  useLayoutEffect(() => {
    current.current = hoverIndex;
  }, [hoverIndex]);

  const setHoverIndex = useCallback(
    (index: number | null) => {
      if (index === current.current) {
        return;
      }

      current.current = index;

      if (!controlled) {
        setInternal(index);
      }

      onHoverChange?.(index, index === null ? null : (data[index] ?? null));
    },
    [controlled, data, onHoverChange]
  );

  return [hoverIndex, setHoverIndex] as const;
}

interface FrameProps<T> {
  children: (frame: {
    width: number;
    height: number;
    layout: SparklineLayout;
    values: number[];
    hoverIndex: number | null;
    color: string;
    gradientId: string;
  }) => ReactNode;
  config: SparklineBaseProps<T>;
  defaultPadding: number;
  includeZero: boolean;
  kind: "point" | "band";
  style: React.CSSProperties | undefined;
}

function SparklineFrame<T>({
  config: {
    "aria-label": ariaLabel,
    data,
    dataKey,
    width: widthProp,
    height = DEFAULT_SPARKLINE_HEIGHT,
    color = chartCssVars.linePrimary,
    padding: paddingProp,
    yDomain,
    interactive = true,
    hoverIndex: hoverIndexProp,
    onHoverChange,
    className,
  },
  style,
  kind,
  includeZero,
  defaultPadding,
  children,
}: FrameProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const width = useSparklineWidth(containerRef, widthProp);
  const gradientId = useId();

  const values = useMemo(
    () => resolveSparklineValues(data, dataKey),
    [data, dataKey]
  );

  const resolvedPadding = resolveSparklinePadding(paddingProp, defaultPadding);
  const { top, right, bottom, left } = resolvedPadding;

  const padding = useMemo(
    () => ({ bottom, left, right, top }),
    [top, right, bottom, left]
  );

  const yMin = yDomain?.[0];
  const yMax = yDomain?.[1];

  const layout = useMemo(
    () =>
      computeSparklineLayout(values, {
        domain: computeSparklineDomain(values, {
          includeZero,
          yDomain: [yMin, yMax],
        }),
        height,
        kind,
        padding,
        width,
      }),
    [values, width, height, padding, kind, yMin, yMax, includeZero]
  );

  const [hoverIndex, setHoverIndex] = useHoverState(
    data,
    hoverIndexProp,
    onHoverChange
  );

  const handlePointerMove = useCallback(
    (event: PointerEvent<SVGSVGElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      setHoverIndex(
        sparklineIndexAtX(event.clientX - rect.left, {
          count: values.length,
          kind,
          padding,
          width,
        })
      );
    },
    [setHoverIndex, values.length, width, padding, kind]
  );

  const handlePointerLeave = useCallback(() => {
    setHoverIndex(null);
  }, [setHoverIndex]);

  const label = ariaLabel ?? describeSparkline(values);

  const sizeStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-height": `${height}px`,
    "--chart-width": widthProp === undefined ? "100%" : `${widthProp}px`,
    ...style,
  };

  return (
    <div
      className={cn(
        "relative h-(--chart-height) w-(--chart-width) min-w-0",
        className
      )}
      ref={containerRef}
      style={sizeStyle}
    >
      {width > 0 ? (
        <svg
          aria-label={label}
          className={cn("block overflow-visible", interactive && "touch-pan-y")}
          height={height}
          onPointerLeave={interactive ? handlePointerLeave : undefined}
          onPointerMove={interactive ? handlePointerMove : undefined}
          role="img"
          width={width}
        >
          {children({
            color,
            gradientId,
            height,
            hoverIndex,
            layout,
            values,
            width,
          })}
        </svg>
      ) : null}
    </div>
  );
}

type AnimatedNumber = number | MotionValue<number>;

function SparklineCrosshairLine({
  x,
  height,
  padding,
  variant,
  gradientId,
}: {
  x: AnimatedNumber;
  height: number;
  padding: SparklinePadding;
  variant: Exclude<SparklineCrosshair, false>;
  gradientId: string;
}) {
  const id = `${gradientId}-crosshair`;

  return (
    <motion.g aria-hidden pointerEvents="none" style={{ x }}>
      {variant === "gradient" ? (
        <>
          <defs>
            <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop
                offset="0"
                stopColor={chartCssVars.crosshair}
                stopOpacity="0"
              />
              <stop
                offset="0.5"
                stopColor={chartCssVars.crosshair}
                stopOpacity="1"
              />
              <stop
                offset="1"
                stopColor={chartCssVars.crosshair}
                stopOpacity="0"
              />
            </linearGradient>
          </defs>
          <rect fill={`url(#${id})`} height={height} width={1} x={-0.5} y={0} />
        </>
      ) : (
        <line
          stroke={chartCssVars.crosshair}
          strokeDasharray={variant === "dashed" ? "2 2" : undefined}
          strokeWidth={1}
          x1={0}
          x2={0}
          y1={padding.top / 2}
          y2={height - padding.bottom / 2}
        />
      )}
    </motion.g>
  );
}

function SparklineDot({
  x,
  y,
  color,
}: {
  x: AnimatedNumber;
  y: AnimatedNumber;
  color: string;
}) {
  return (
    <motion.circle
      aria-hidden
      cx={x}
      cy={y}
      fill={color}
      pointerEvents="none"
      r={3}
      stroke={chartCssVars.background}
      strokeWidth={1.5}
    />
  );
}

interface HoverMarksProps {
  color: string;
  crosshair: SparklineCrosshair;
  dot: boolean;
  fallbackY: number;
  gradientId: string;
  height: number;
  padding: SparklinePadding;
  point: SparklineLayout["points"][number];
}

function HoverMarksView({
  x,
  y,
  showDot,
  height,
  padding,
  crosshair,
  dot,
  color,
  gradientId,
}: Omit<HoverMarksProps, "point" | "fallbackY"> & {
  x: AnimatedNumber;
  y: AnimatedNumber;
  showDot: boolean;
}) {
  return (
    <>
      {crosshair !== undefined && crosshair !== false ? (
        <SparklineCrosshairLine
          gradientId={gradientId}
          height={height}
          padding={padding}
          variant={crosshair}
          x={x}
        />
      ) : null}
      {dot && showDot ? <SparklineDot color={color} x={x} y={y} /> : null}
    </>
  );
}

function SpringHoverMarks({
  point,
  fallbackY,
  spring,
  ...rest
}: HoverMarksProps & { spring: SparklineSpringConfig }) {
  const targetY = Number.isFinite(point.y) ? point.y : fallbackY;
  const x = useSpring(point.x, spring);
  const y = useSpring(targetY, spring);
  useLayoutEffect(() => {
    x.set(point.x);
    y.set(targetY);
  }, [x, y, point.x, targetY]);

  return (
    <HoverMarksView showDot={Number.isFinite(point.y)} x={x} y={y} {...rest} />
  );
}

function HoverMarks({
  spring,
  point,
  fallbackY,
  ...rest
}: HoverMarksProps & { spring: SparklineSpringConfig | null }) {
  const reducedMotion = useReducedMotion();

  if (spring && reducedMotion !== true) {
    return (
      <SpringHoverMarks
        fallbackY={fallbackY}
        point={point}
        spring={spring}
        {...rest}
      />
    );
  }

  return (
    <HoverMarksView
      showDot={Number.isFinite(point.y)}
      x={point.x}
      y={point.y}
      {...rest}
    />
  );
}

function SparklineHighlight({
  layout,
  hoverIndex,
  height,
  lineRef,
  stroke,
  strokeWidth,
}: {
  layout: SparklineLayout;
  hoverIndex: number;
  height: number;
  lineRef: RefObject<SVGPathElement | null>;
  stroke: string;
  strokeWidth: number;
}) {
  const clipId = useId();
  const highlightRef = useRef<SVGPathElement>(null);
  const { points } = layout;
  const start = points[Math.max(0, hoverIndex - 1)]?.x ?? 0;
  const end = points[Math.min(points.length - 1, hoverIndex + 1)]?.x ?? 0;
  const x = useSpring(start, HIGHLIGHT_SPRING);
  const width = useSpring(end - start, HIGHLIGHT_SPRING);

  useLayoutEffect(() => {
    highlightRef.current?.setAttribute(
      "d",
      lineRef.current?.getAttribute("d") ?? ""
    );

    if (prefersReducedMotion()) {
      x.jump(start);
      width.jump(end - start);
    } else {
      x.set(start);
      width.set(end - start);
    }
  });

  return (
    <g aria-hidden pointerEvents="none">
      <defs>
        <clipPath id={clipId}>
          <motion.rect
            height={height + strokeWidth * 2}
            width={width}
            x={x}
            y={-strokeWidth}
          />
        </clipPath>
      </defs>
      <motion.path
        animate={{ opacity: 1 }}
        clipPath={`url(#${clipId})`}
        fill="none"
        initial={{ opacity: 0 }}
        ref={highlightRef}
        stroke={stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={strokeWidth}
        transition={{ duration: 0.4, ease: "easeInOut" }}
      />
    </g>
  );
}

function HoverOverlay({
  layout,
  hoverIndex,
  spring,
  ...rest
}: Omit<HoverMarksProps, "point" | "fallbackY"> & {
  layout: SparklineLayout;
  hoverIndex: number | null;
  spring: SparklineSpringConfig | null;
}) {
  const point = hoverIndex === null ? undefined : layout.points[hoverIndex];

  if (!point) {
    return null;
  }

  return (
    <HoverMarks
      fallbackY={layout.baselineY}
      point={point}
      spring={spring}
      {...rest}
    />
  );
}

function resolveHoverSpring(
  hoverTransition: boolean,
  springConfig: Partial<SparklineSpringConfig> | undefined
) {
  return hoverTransition
    ? { ...DEFAULT_SPARKLINE_HOVER_SPRING, ...springConfig }
    : null;
}

function LineOrAreaPaths({
  variant,
  layout,
  width,
  height,
  padding,
  curve,
  strokeWidth,
  color,
  fill,
  fillOpacity,
  endDot,
  hoverIndex,
  crosshair,
  dot,
  gradientId,
  animate,
  animationDuration,
  animationEasing,
  dataTransitionDuration,
  groupRef,
  lineRef,
  spring,
  showHighlight,
  inactiveOpacity,
}: {
  variant: "line" | "area";
  layout: SparklineLayout;
  width: number;
  height: number;
  padding: SparklinePadding;
  curve: SparklineCurve;
  strokeWidth: number;
  color: string;
  fill: "gradient" | "solid";
  fillOpacity: number;
  endDot: boolean;
  hoverIndex: number | null;
  crosshair: SparklineCrosshair;
  dot: boolean;
  gradientId: string;
  animate: boolean;
  animationDuration: number;
  animationEasing: string;
  dataTransitionDuration: number;
  groupRef: RefObject<SVGGElement | null>;
  lineRef: RefObject<SVGPathElement | null>;
  spring: SparklineSpringConfig | null;
  showHighlight: boolean;
  inactiveOpacity: number;
}) {
  const linePath = useMemo(
    () => buildSparklineLinePath(layout.points, curve),
    [layout, curve]
  );

  const areaPath = useMemo(
    () =>
      variant === "area"
        ? buildSparklineAreaPath(layout.points, curve, layout.baselineY)
        : "",
    [variant, layout, curve]
  );

  const areaRef = useRef<SVGPathElement>(null);
  useDataTransition(layout, width, dataTransitionDuration, (frame) => {
    lineRef.current?.setAttribute(
      "d",
      buildSparklineLinePath(frame.points, curve)
    );
    areaRef.current?.setAttribute(
      "d",
      buildSparklineAreaPath(frame.points, curve, frame.baselineY)
    );
  });

  useEnterAnimation(variant === "line" ? lineRef : groupRef, width > 0, {
    animate,
    duration: animationDuration,
    easing: animationEasing,
    keyframes: variant === "line" ? drawKeyframes : wipeKeyframes,
  });

  const fillId = `${gradientId}-fill`;
  let last: SparklineLayout["points"][number] | undefined;

  for (let i = layout.points.length - 1; i >= 0 && !last; i -= 1) {
    const point = layout.points[i];

    if (point && Number.isFinite(point.y)) {
      last = point;
    }
  }

  return (
    <>
      <g
        aria-hidden
        ref={groupRef}
        opacity={hoverIndex === null ? 1 : inactiveOpacity}
        className={HOVER_FADE_CLASS_NAME}
      >
        {variant === "area" ? (
          <>
            {fill === "gradient" ? (
              <defs>
                <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1">
                  <stop
                    offset="0"
                    stopColor={color}
                    stopOpacity={fillOpacity}
                  />
                  <stop offset="1" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
            ) : null}
            <path
              d={areaPath}
              fill={fill === "gradient" ? `url(#${fillId})` : color}
              fillOpacity={fill === "gradient" ? 1 : fillOpacity}
              ref={areaRef}
            />
          </>
        ) : null}
        <path
          d={linePath}
          fill="none"
          pathLength={1}
          ref={lineRef}
          stroke={color}
          strokeDasharray={variant === "line" ? 1 : undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={strokeWidth}
        />
      </g>
      {showHighlight && hoverIndex !== null ? (
        <SparklineHighlight
          height={height}
          hoverIndex={hoverIndex}
          layout={layout}
          lineRef={lineRef}
          stroke={color}
          strokeWidth={strokeWidth}
        />
      ) : null}
      {endDot && hoverIndex === null && last ? (
        <SparklineDot color={color} x={last.x} y={last.y} />
      ) : null}
      <HoverOverlay
        color={color}
        crosshair={crosshair}
        dot={dot}
        gradientId={gradientId}
        height={height}
        hoverIndex={hoverIndex}
        layout={layout}
        padding={padding}
        spring={spring}
      />
    </>
  );
}

function LineOrArea<T>({
  config,
  style,
  variant,
}: {
  config: AreaSparklineProps<T>;
  style: React.CSSProperties | undefined;
  variant: "line" | "area";
}) {
  const {
    curve = "monotone",
    strokeWidth = 1.5,
    endDot = false,
    fill = "gradient",
    animate = true,
    animationDuration = DEFAULT_SPARKLINE_ANIMATION_DURATION_MS,
    animationEasing = DEFAULT_ANIMATION_EASING,
    dataTransitionDuration = DEFAULT_SPARKLINE_DATA_TRANSITION_MS,
    crosshair = "dashed",
    dot = true,
    hoverTransition = true,
    springConfig,
    showHighlight = true,
    inactiveOpacity = 0.5,
  } = config;

  const fillOpacity = config.fillOpacity ?? (variant === "area" ? 0.3 : 0);
  const spring = resolveHoverSpring(hoverTransition, springConfig);
  const padding = resolveSparklinePadding(config.padding, 4);
  const groupRef = useRef<SVGGElement>(null);
  const lineRef = useRef<SVGPathElement>(null);

  return (
    <SparklineFrame
      config={config}
      defaultPadding={4}
      includeZero={false}
      kind="point"
      style={style}
    >
      {({ width, height, layout, hoverIndex, color, gradientId }) => (
        <LineOrAreaPaths
          animate={animate}
          animationDuration={animationDuration}
          animationEasing={animationEasing}
          color={color}
          crosshair={crosshair}
          curve={curve}
          dataTransitionDuration={animate ? dataTransitionDuration : 0}
          dot={dot}
          endDot={endDot}
          fill={fill}
          fillOpacity={fillOpacity}
          gradientId={gradientId}
          groupRef={groupRef}
          height={height}
          hoverIndex={hoverIndex}
          inactiveOpacity={showHighlight ? inactiveOpacity : 1}
          layout={layout}
          lineRef={lineRef}
          padding={padding}
          showHighlight={showHighlight}
          spring={spring}
          strokeWidth={strokeWidth}
          variant={variant}
          width={width}
        />
      )}
    </SparklineFrame>
  );
}

function LineSparklineImpl<T>({ style, ...config }: LineSparklineProps<T>) {
  return <LineOrArea config={config} style={style} variant="line" />;
}

function AreaSparklineImpl<T>({ style, ...config }: AreaSparklineProps<T>) {
  return <LineOrArea config={config} style={style} variant="area" />;
}

function BarPaths({
  layout,
  width,
  height,
  padding,
  barGap,
  barRadius,
  inactiveOpacity,
  color,
  hoverIndex,
  crosshair,
  dot,
  gradientId,
  animate,
  animationDuration,
  animationEasing,
  dataTransitionDuration,
  groupRef,
  spring,
}: {
  layout: SparklineLayout;
  width: number;
  height: number;
  padding: SparklinePadding;
  barGap: number;
  barRadius: number;
  inactiveOpacity: number;
  color: string;
  hoverIndex: number | null;
  crosshair: SparklineCrosshair;
  dot: boolean;
  gradientId: string;
  animate: boolean;
  animationDuration: number;
  animationEasing: string;
  dataTransitionDuration: number;
  groupRef: RefObject<SVGGElement | null>;
  spring: SparklineSpringConfig | null;
}) {
  const barsRef = useRef<SVGPathElement>(null);
  useDataTransition(layout, width, dataTransitionDuration, (frame) => {
    barsRef.current?.setAttribute(
      "d",
      buildSparklineBarsPath(frame, { gap: barGap, radius: barRadius })
    );
  });

  const barsPath = useMemo(
    () => buildSparklineBarsPath(layout, { gap: barGap, radius: barRadius }),
    [layout, barGap, barRadius]
  );

  const keyframes = useMemo<Keyframe[]>(
    () => [
      {
        clipPath: "inset(0 100% 0 0)",
        transform: "scaleY(0)",
        transformOrigin: `0 ${layout.baselineY}px`,
      },
      {
        clipPath: "inset(0 0% 0 0)",
        transform: "scaleY(1)",
        transformOrigin: `0 ${layout.baselineY}px`,
      },
    ],
    [layout.baselineY]
  );

  useEnterAnimation(groupRef, width > 0, {
    animate,
    duration: animationDuration,
    easing: animationEasing,
    keyframes,
  });

  const hovered = hoverIndex === null ? undefined : layout.points[hoverIndex];

  return (
    <>
      <g aria-hidden ref={groupRef}>
        <path
          d={barsPath}
          fill={color}
          ref={barsRef}
          opacity={hovered ? inactiveOpacity : 1}
          className={HOVER_FADE_CLASS_NAME}
        />
        <AnimatePresence>
          {hovered && hoverIndex !== null && Number.isFinite(hovered.y) ? (
            <motion.path
              animate={{ opacity: 1 }}
              d={buildSparklineBarSegment(
                hovered.x,
                sparklineBarWidth(layout.band, barGap),
                hovered.y,
                layout.baselineY,
                barRadius
              )}
              exit={{ opacity: 0 }}
              fill={color}
              initial={{ opacity: inactiveOpacity }}
              key={hoverIndex}
              transition={{ duration: 0.2, ease: "easeInOut" }}
            />
          ) : null}
        </AnimatePresence>
      </g>
      <HoverOverlay
        color={color}
        crosshair={crosshair}
        dot={dot}
        gradientId={gradientId}
        height={height}
        hoverIndex={hoverIndex}
        layout={layout}
        padding={padding}
        spring={spring}
      />
    </>
  );
}

function BarSparklineImpl<T>({ style, ...config }: BarSparklineProps<T>) {
  const {
    barGap = 2,
    barRadius = 1,
    inactiveOpacity = 0.4,
    animate = true,
    animationDuration = DEFAULT_SPARKLINE_ANIMATION_DURATION_MS,
    animationEasing = DEFAULT_ANIMATION_EASING,
    dataTransitionDuration = DEFAULT_SPARKLINE_DATA_TRANSITION_MS,
    crosshair = "dashed",
    dot = true,
    hoverTransition = true,
    springConfig,
  } = config;

  const spring = resolveHoverSpring(hoverTransition, springConfig);
  const padding = resolveSparklinePadding(config.padding, 2);
  const groupRef = useRef<SVGGElement>(null);

  return (
    <SparklineFrame
      config={config}
      defaultPadding={2}
      includeZero
      kind="band"
      style={style}
    >
      {({ width, height, layout, hoverIndex, color, gradientId }) => (
        <BarPaths
          animate={animate}
          animationDuration={animationDuration}
          animationEasing={animationEasing}
          barGap={barGap}
          barRadius={barRadius}
          color={color}
          crosshair={crosshair}
          dataTransitionDuration={animate ? dataTransitionDuration : 0}
          dot={dot}
          gradientId={gradientId}
          groupRef={groupRef}
          height={height}
          hoverIndex={hoverIndex}
          inactiveOpacity={inactiveOpacity}
          layout={layout}
          padding={padding}
          spring={spring}
          width={width}
        />
      )}
    </SparklineFrame>
  );
}

function memoSparkline<Sparkline extends (props: never) => React.ReactNode>(
  sparkline: Sparkline
) {
  const component: unknown = memo(sparkline);

  // SAFETY: `memo` returns a component with the props of `sparkline`.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the types of `memo` drop the row type parameter
  return component as Sparkline;
}

/** Tiny line chart — one path, no axes, minimal hover crosshair + dot. */
export const LineSparkline = memoSparkline(LineSparklineImpl);

/** Tiny area chart — line over a gradient or solid fill. */
export const AreaSparkline = memoSparkline(AreaSparklineImpl);

/** Tiny bar chart — all bars drawn as a single path. */
export const BarSparkline = memoSparkline(BarSparklineImpl);

/**
 * Lift a sparkline's hover state so you can display the hovered value.
 * Spread `sparklineProps` onto one sparkline — or several to sync their
 * crosshairs.
 *
 * ```tsx
 * const hover = useSparklineHover<Row>();
 * <span>{hover.datum?.value ?? latest}</span>
 * <LineSparkline data={rows} dataKey="value" {...hover.sparklineProps} />
 * ```
 */
export function useSparklineHover<T>() {
  const [state, setState] = useState<{ index: number | null; datum: T | null }>(
    { datum: null, index: null }
  );

  const onHoverChange = useCallback((index: number | null, datum: T | null) => {
    setState({ datum, index });
  }, []);

  const sparklineProps = useMemo(
    () => ({ hoverIndex: state.index, onHoverChange }),
    [state.index, onHoverChange]
  );

  return {
    datum: state.datum,
    index: state.index,
    isHovering: state.index !== null,
    sparklineProps,
  };
}

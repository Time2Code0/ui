"use client";

import type { ReactNode } from "react";
import type { ChartDatum } from "../chart-utils/chart-data";

import { createContext, use, useId, useMemo } from "react";

import { motion } from "motion/react";

import { useChartHover, useChartStable } from "../chart-core/chart-context";
import { transitionWithDelay } from "../chart-utils/animation";
import { isNumber } from "../chart-utils/type-guards";
import { resolveBarStaggerDelay } from "./bar-geometry";

const BAR_DEPTH_MIN_PX = 0.5;

const BAR_FADED_OPACITY = 0.3;

const DEFAULT_BAR_COLOR = "var(--color-chart-1)";

const DEFAULT_GROUND_SHADOW = 0.26;

const GLASS_TIP_OPACITY = 0.2;

const PULSE_WAVE_HEIGHT_RATIO = 0.55;

const PULSE_WAVE_HEIGHT_MIN_PX = 36;

const PULSE_WAVE_DURATION_S = 2.4;

const PULSE_WAVE_PEAK_OPACITY = 0.85;

const BAR_HOVER_TRANSITION = { duration: 0.15, ease: "easeOut" as const };

export interface BarDepthEntry {
  bandWidth: number;
  bandX: number;
  barHeight: number;
  /** y of the chart's baseline (= `yScale(0)`). For positive bars this equals
   * `bottomY`; for negative bars it equals `topY`. Used as the grow-from
   * anchor for both the clipPath (side face) and the glass rect. */
  baselineY: number;
  /** Visual bottom of the bar in screen Y. */
  bottomY: number;
  /** Index in the original `data` array — used for stagger calc. NOT the
   * index in this entries list. */
  dataIndex: number;
  /** Original datum reference — handed back to `colorAccessor` /
   * `segmentsAccessor` so consumers can color or split bars without
   * bar-depth knowing the data shape. */
  datum: ChartDatum;
  /** Side-face thickness in px (0 = dead-center bar / dense chart). */
  depth: number;
  /** True when this bar is the active bar (`dataIndex === activeIndex`).
   * Used only by `<BarPulse>`; geometry is identical regardless. */
  isActive: boolean;
  /** True when the bar's value is negative — the bar extends downward from
   * the baseline. The lid still sits at the baseline; the side parallelogram
   * grows downward instead of upward. */
  isNegative: boolean;
  isRightOfCenter: boolean;
  label: string;
  /** Un-trimmed natural pixel height of the bar (= `|baselineY - yScale(value)|`).
   * Segment heights are scaled against this so they line up with `<Bar>`. */
  naturalHeight: number;
  perspectiveRise: number;
  /** Visual top of the bar in screen Y (smaller y = higher on screen). */
  topY: number;
  /** Pixels subtracted from the bar's visual top (and added to `topY`) so the
   * lid's back edge lands at `yScale(value)` regardless of depth. */
  topYTrim: number;
}

/** One segment of a stacked bar, in stack order bottom→top. The values across
 * all segments should sum to the bar's value; bar-depth uses the proportions
 * to pick segment boundaries that line up with the front face's stacking. */
export interface BarDepthSegment {
  color: string;
  value: number;
}

/** Resolve a per-datum color, falling back to the shared `color` default. */
type ColorAccessor = (datum: ChartDatum, index: number) => string;

function resolveColor(
  datum: ChartDatum,
  index: number,
  color: string,
  colorAccessor?: ColorAccessor
) {
  return colorAccessor?.(datum, index) ?? color;
}

function sideFacePath(e: BarDepthEntry, topEdge: number, bottomEdge: number) {
  const rise = e.perspectiveRise;

  if (e.isRightOfCenter) {
    const x = e.bandX;

    return `M ${x} ${topEdge} L ${x - e.depth} ${topEdge - rise} L ${x - e.depth} ${bottomEdge - rise} L ${x} ${bottomEdge} Z`;
  }

  const x = e.bandX + e.bandWidth;

  return `M ${x} ${topEdge} L ${x + e.depth} ${topEdge - rise} L ${x + e.depth} ${bottomEdge - rise} L ${x} ${bottomEdge} Z`;
}

function lidFacePath(e: BarDepthEntry) {
  const rise = e.perspectiveRise;
  const left = e.bandX;
  const right = e.bandX + e.bandWidth;

  if (e.isRightOfCenter) {
    return `M ${left} ${e.topY} L ${right} ${e.topY} L ${right - e.depth} ${e.topY - rise} L ${left - e.depth} ${e.topY - rise} Z`;
  }

  return `M ${left} ${e.topY} L ${right} ${e.topY} L ${right + e.depth} ${e.topY - rise} L ${left + e.depth} ${e.topY - rise} Z`;
}

function buildSidePieces(
  e: BarDepthEntry,
  visibleSegments: BarDepthSegment[] | null,
  baseColor: string
) {
  if (!(visibleSegments && visibleSegments.length > 0)) {
    return [{ color: baseColor, path: sideFacePath(e, e.topY, e.bottomY) }];
  }

  const totalValue = visibleSegments.reduce((sum, s) => sum + s.value, 0);
  const pieces: { path: string; color: string }[] = [];
  let cursorY = e.bottomY;

  for (let i = 0; i < visibleSegments.length; i += 1) {
    const seg = visibleSegments[i];

    if (!seg) {
      continue;
    }

    const isTopmost = i === visibleSegments.length - 1;
    const segScaledHeight = (seg.value / totalValue) * e.naturalHeight;

    const segHeight = isTopmost
      ? Math.max(0, segScaledHeight - e.topYTrim)
      : segScaledHeight;

    const segBottomY = cursorY;
    const segTopY = cursorY - segHeight;
    cursorY = segTopY;
    pieces.push({
      color: seg.color,
      path: sideFacePath(e, segTopY, segBottomY),
    });
  }

  return pieces;
}

interface BarDepthContextValue {
  /**
   * Opacity (0–1) of the baseline contact shadow. 0 removes it.
   * @default 0.26
   */
  groundShadow?: number;
  /**
   * Minimum bar height in px — floors short/zero bars so they stay visible.
   * Match the value passed to `<Bar minBarHeight>`.
   * @default 0
   */
  minBarHeight?: number;
  /** Stacked segments (bottom→top) for each datum */
  segmentsAccessor?: (
    datum: ChartDatum
  ) => BarDepthSegment[] | null | undefined;
}

const BarDepthContext = createContext<BarDepthContextValue>({});

export interface BarDepthProviderProps extends BarDepthContextValue {
  /** Bars and depth surfaces that share the provider */
  children: ReactNode;
}

/**
 * Provides shared bar-depth configuration to every depth surface beneath it.
 * Wrap a `<BarChart>` whose children include `<BarDepthBack>` /
 * `<BarDepthFront>` / `<BarPulse>` with this provider to:
 *   - split stacked bars into per-segment side faces (`segmentsAccessor`),
 *   - tune the baseline contact shadow (`groundShadow`, default 0.26; 0 = off),
 *   - floor short/zero bars so they stay visible (`minBarHeight`; pair with the
 *     same value on `<Bar minBarHeight>`).
 *
 * Because the glass gradient is chart-wide (one Y-anchored ramp shared by the
 * front face and the side glass), the provider is the single source of truth —
 * so the surfaces can never disagree.
 */
export function BarDepthProvider({
  segmentsAccessor,
  groundShadow,
  minBarHeight,
  children,
}: BarDepthProviderProps) {
  const value = useMemo<BarDepthContextValue>(
    () => ({ groundShadow, minBarHeight, segmentsAccessor }),
    [segmentsAccessor, groundShadow, minBarHeight]
  );

  return (
    <BarDepthContext.Provider value={value}>
      {children}
    </BarDepthContext.Provider>
  );
}

BarDepthProvider.displayName = "BarDepthProvider";

function buildPosBarStops(groundShadow: number) {
  return [
    {
      color: "var(--color-white)",
      offset: "0%",
      opacity: String(GLASS_TIP_OPACITY),
    },
    { color: "var(--color-white)", offset: "3%", opacity: "0.09" },
    { color: "var(--color-white)", offset: "8%", opacity: "0.02" },
    { color: "var(--color-white)", offset: "55%", opacity: "0" },
    {
      color: "var(--color-black)",
      offset: "100%",
      opacity: String(groundShadow),
    },
  ];
}

function buildNegBarStops(groundShadow: number) {
  return [
    {
      color: "var(--color-black)",
      offset: "0%",
      opacity: String(groundShadow),
    },
    { color: "var(--color-white)", offset: "45%", opacity: "0" },
    { color: "var(--color-white)", offset: "92%", opacity: "0.02" },
    { color: "var(--color-white)", offset: "97%", opacity: "0.09" },
    {
      color: "var(--color-white)",
      offset: "100%",
      opacity: String(GLASS_TIP_OPACITY),
    },
  ];
}

function useGlassStops() {
  const { groundShadow = DEFAULT_GROUND_SHADOW } = use(BarDepthContext);

  return useMemo(
    () => ({
      negStops: buildNegBarStops(groundShadow),
      posStops: buildPosBarStops(groundShadow),
    }),
    [groundShadow]
  );
}

function readBarValue(d: ChartDatum, key: string) {
  const v = key ? d[key] : undefined;

  return isNumber(v) ? v : 0;
}

function sumSegments(segments: BarDepthSegment[]) {
  return segments.reduce((sum, segment) => sum + segment.value, 0);
}

function topSegmentHeight(segments: BarDepthSegment[], barHeight: number) {
  const topmost = segments.at(-1);

  return topmost
    ? (topmost.value / sumSegments(segments)) * barHeight
    : barHeight;
}

const BAR_DEPTH_MAX_PX = 7;

/**
 * Maximum side-face depth in px for a chart, clamped so depth never spills past
 * the gap between bars. `stepWidth` is d3-scaleBand's `step()` (bandwidth +
 * gap); `bandWidth` is a single bar's width. Returns 0 for gapless/dense charts.
 */
export function barDepthMaxDepth(stepWidth: number, bandWidth: number) {
  const gap = Math.max(0, stepWidth - bandWidth);

  return Math.min(bandWidth * 0.22, Math.max(0, gap - 1), BAR_DEPTH_MAX_PX);
}

const BAR_DEPTH_PERSPECTIVE_RATIO = 0.45;

/**
 * Per-bar side-face depth + perspective rise.
 *
 * - `absOffset` ∈ [0, 1]: the bar's normalized distance from the chart's
 *   horizontal center. 0 = dead center (no depth); 1 = chart edge (full depth).
 * - `naturalHeight`: the bar's pixel height. Depth is capped by it so a short
 *   bar's side never reads wider than the bar is tall.
 * - `maxDepth`: from `barDepthMaxDepth`.
 */
export function barDepthAndRise(
  absOffset: number,
  naturalHeight: number,
  maxDepth: number
) {
  const offset = Math.min(1, Math.max(0, absOffset));
  const cappedMaxDepth = Math.min(maxDepth, Math.max(0, naturalHeight));
  const depth = offset * cappedMaxDepth;

  return { depth, perspectiveRise: depth * BAR_DEPTH_PERSPECTIVE_RATIO };
}

/**
 * Compute per-bar 3D depth geometry from chart context.
 *
 * Memoized on the chart's scales + data, so calling this from sibling layers
 * within the same chart is essentially free after the first settles. Returns
 * one entry per renderable bar; bars with no resolvable height are excluded.
 *
 * Negative-value bars are kept — `isNegative` flips the entry's geometry so
 * the side parallelogram and lid render in the correct direction.
 *
 * Exported for advanced consumers that want to render custom layers aligned
 * with the same geometry (e.g. labels above each bar's top face).
 */
export function useBarDepthEntries(dataKey: string, activeIndex?: number) {
  const {
    data,
    barScale,
    bandWidth,
    yScale,
    innerHeight,
    innerWidth,
    barXAccessor,
  } = useChartStable();

  const { segmentsAccessor, minBarHeight = 0 } = use(BarDepthContext);

  return useMemo(() => {
    if (!(
      barScale &&
      bandWidth !== undefined &&
      bandWidth !== 0 &&
      barXAccessor
    )) {
      return [];
    }

    const centerX = innerWidth / 2;
    const zeroY = yScale(0) ?? innerHeight;

    const maxDepth = barDepthMaxDepth(barScale.step(), bandWidth);

    return data.flatMap((d, dataIndex) => {
      const visibleSegs =
        segmentsAccessor?.(d)?.filter((s) => s.value > 0) ?? [];

      const value =
        visibleSegs.length > 0
          ? sumSegments(visibleSegs)
          : readBarValue(d, dataKey);

      const isActive = activeIndex !== undefined && dataIndex === activeIndex;
      const isNegative = value < 0;
      const label = barXAccessor(d);
      const bandX = barScale(label) ?? 0;
      const cx = bandX + bandWidth / 2;

      const valuePos = yScale(value) ?? innerHeight;
      const rawHeight = Math.abs(zeroY - valuePos);

      const naturalHeight = isNegative
        ? rawHeight
        : Math.max(rawHeight, minBarHeight);

      if (naturalHeight <= 0) {
        return [];
      }

      const isFloored = !isNegative && rawHeight < naturalHeight;

      const offsetFromCenter = centerX > 0 ? (cx - centerX) / centerX : 0;
      const isRightOfCenter = offsetFromCenter > 0;
      const absOffset = Math.min(1, Math.abs(offsetFromCenter));

      const { depth, perspectiveRise: rawRise } = barDepthAndRise(
        absOffset,
        naturalHeight,
        maxDepth
      );

      const perspectiveRise = isNegative ? 0 : rawRise;

      const isValueBar = naturalHeight > 0 && !isNegative && !isFloored;

      const topYTrim = isValueBar
        ? Math.min(
            perspectiveRise,
            Math.max(0, topSegmentHeight(visibleSegs, naturalHeight) - 1)
          )
        : 0;

      const topY = isNegative ? zeroY : zeroY - naturalHeight + topYTrim;
      const bottomY = isNegative ? zeroY + naturalHeight : zeroY;
      const barHeight = bottomY - topY;

      return [
        {
          bandWidth,
          bandX,
          barHeight,
          baselineY: zeroY,
          bottomY,
          dataIndex,
          datum: d,
          depth,
          isActive,
          isNegative,
          isRightOfCenter,
          label,
          naturalHeight,
          perspectiveRise,
          topY,
          topYTrim,
        },
      ];
    });
  }, [
    data,
    barScale,
    bandWidth,
    yScale,
    innerHeight,
    innerWidth,
    barXAccessor,
    segmentsAccessor,
    minBarHeight,
    dataKey,
    activeIndex,
  ]);
}

function useBarDepthStagger() {
  const { data, animationDuration } = useChartStable();

  return resolveBarStaggerDelay(animationDuration, data.length);
}

export interface BarDepthBackProps {
  /** Solid color for the side + top faces. @default var(--color-chart-1) */
  color?: string;
  /** Per-bar color override; takes precedence over `color` when provided. */
  colorAccessor?: ColorAccessor;
  /** Key in data for the bar value. Match the sibling `<Bar dataKey>`. */
  dataKey: string;
}

/**
 * Renders the back surfaces (side + top faces) of the 3D bar effect.
 *
 * Place BEFORE the `<Bar>` elements in `<BarChart>` children so the bar's
 * solid front face occludes any depth that would extend into an adjacent
 * column. Skips bars at chart center (depth ≈ 0) and dense charts.
 *
 * For stacked bars, wrap the `<BarChart>` in a
 * `<BarDepthProvider segmentsAccessor={...}>` so the side face splits into
 * per-segment parallelograms and the lid color matches the topmost segment.
 */
export function BarDepthBack({
  dataKey,
  color = DEFAULT_BAR_COLOR,
  colorAccessor,
}: BarDepthBackProps) {
  const { isLoaded, enterTransition, revealEpoch = 0 } = useChartStable();
  const { hoveredBarIndex } = useChartHover();
  const { segmentsAccessor } = use(BarDepthContext);
  const entries = useBarDepthEntries(dataKey);
  const stagger = useBarDepthStagger();
  const { posStops: glassStops, negStops: glassNegStops } = useGlassStops();
  const idPrefix = useId().replaceAll(/[^a-z0-9]/giu, "_");

  const sideShadeRtl = `bdb-side-rtl-${idPrefix}`;
  const sideShadeLtr = `bdb-side-ltr-${idPrefix}`;
  const topShade = `bdb-top-${idPrefix}`;
  const sideGlass = `bdb-glass-${idPrefix}`;
  const sideGlassNeg = `bdb-glass-neg-${idPrefix}`;

  return (
    <g data-slot="bar-depth-back" pointerEvents="none">
      <defs>
        <linearGradient id={sideShadeRtl} x1="1" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--color-black)" stopOpacity="0.05" />
          <stop
            offset="100%"
            stopColor="var(--color-black)"
            stopOpacity="0.55"
          />
        </linearGradient>
        <linearGradient id={sideShadeLtr} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--color-black)" stopOpacity="0.05" />
          <stop
            offset="100%"
            stopColor="var(--color-black)"
            stopOpacity="0.55"
          />
        </linearGradient>
        <linearGradient id={topShade} x1="0" x2="0" y1="1" y2="0">
          <stop offset="0%" stopColor="var(--color-black)" stopOpacity="0" />
          <stop
            offset="100%"
            stopColor="var(--color-black)"
            stopOpacity="0.18"
          />
        </linearGradient>
        <linearGradient id={sideGlass} x1="0" x2="0" y1="0" y2="1">
          {glassStops.map((stop) => (
            <stop
              key={`${stop.offset}-${stop.opacity}`}
              offset={stop.offset}
              stopColor={stop.color}
              stopOpacity={stop.opacity}
            />
          ))}
        </linearGradient>
        <linearGradient id={sideGlassNeg} x1="0" x2="0" y1="0" y2="1">
          {glassNegStops.map((stop) => (
            <stop
              key={`${stop.offset}-${stop.opacity}`}
              offset={stop.offset}
              stopColor={stop.color}
              stopOpacity={stop.opacity}
            />
          ))}
        </linearGradient>
      </defs>

      {entries.map((e) => {
        if (e.depth < BAR_DEPTH_MIN_PX) {
          return null;
        }

        const rawSegments = segmentsAccessor?.(e.datum);
        const visibleSegments = rawSegments?.filter((s) => s.value > 0) ?? null;

        const baseColor = resolveColor(
          e.datum,
          e.dataIndex,
          color,
          colorAccessor
        );

        const sidePieces = buildSidePieces(e, visibleSegments, baseColor);
        const fullSidePath = sideFacePath(e, e.topY, e.bottomY);
        const topPath = lidFacePath(e);
        const topColor = visibleSegments?.at(-1)?.color ?? baseColor;

        const delay = e.dataIndex * stagger;

        const growTransition = isLoaded
          ? { duration: 0.3, ease: "easeOut" as const }
          : transitionWithDelay(enterTransition, delay);

        const isFaded =
          hoveredBarIndex !== undefined &&
          hoveredBarIndex !== null &&
          hoveredBarIndex !== e.dataIndex;

        const sideShadeId = e.isRightOfCenter ? sideShadeRtl : sideShadeLtr;
        const safeId = e.label.replaceAll(/[^a-z0-9]/giu, "_");
        const clipId = `bdb-clip-${idPrefix}-${safeId}`;

        const fadesIn = !isLoaded && e.isNegative;

        const lidEntrance = {
          animate: { opacity: 1, y: 0 },
          initial: isLoaded
            ? (false as const)
            : { opacity: fadesIn ? 0 : 1, y: fadesIn ? 0 : e.barHeight },
          transition: { opacity: growTransition, y: growTransition },
        };

        return (
          <motion.g
            animate={{ opacity: isFaded ? BAR_FADED_OPACITY : 1 }}
            initial={false}
            key={e.label}
            transition={BAR_HOVER_TRANSITION}
          >
            <defs>
              <clipPath id={clipId}>
                <motion.rect
                  animate={{
                    height: e.barHeight + e.perspectiveRise,
                    y: e.topY - e.perspectiveRise,
                  }}
                  initial={isLoaded ? false : { height: 0, y: e.baselineY }}
                  key={`${clipId}-${revealEpoch}-${isLoaded}`}
                  transition={growTransition}
                  width={e.bandWidth + 2 * e.depth + 2}
                  x={e.bandX - e.depth - 1}
                />
              </clipPath>
            </defs>
            <g clipPath={`url(#${clipId})`}>
              {sidePieces.map((piece) => (
                <path d={piece.path} fill={piece.color} key={piece.path} />
              ))}
              <path d={fullSidePath} fill={`url(#${sideShadeId})`} />
              <path
                d={fullSidePath}
                fill={`url(#${e.isNegative ? sideGlassNeg : sideGlass})`}
              />
            </g>

            <motion.g
              animate={lidEntrance.animate}
              initial={lidEntrance.initial}
              key={`lid-${safeId}-${revealEpoch}-${isLoaded}`}
              transition={lidEntrance.transition}
            >
              <path d={topPath} fill={topColor} />
              <path
                d={topPath}
                fill="var(--color-white)"
                fillOpacity={GLASS_TIP_OPACITY}
              />
              <path d={topPath} fill={`url(#${topShade})`} />
            </motion.g>
          </motion.g>
        );
      })}
    </g>
  );
}

BarDepthBack.displayName = "BarDepthBack";

BarDepthBack.__isBarDepthLayer = true;

export interface BarDepthFrontProps {
  /** Key in data for the bar value. Match the sibling `<Bar dataKey>`. */
  dataKey: string;
}

/**
 * Renders the front surface: a glossy glass sheen over the bar's solid fill.
 * Place AFTER the `<Bar>` elements in `<BarChart>` children so the gradient
 * sits on top of the bar.
 *
 * Reads `segmentsAccessor` from the surrounding `<BarDepthProvider>` (if any)
 * via `useBarDepthEntries`, so the glass rectangle's `topY` automatically
 * matches the lid+side's trim. No prop wiring required.
 */
export function BarDepthFront({ dataKey }: BarDepthFrontProps) {
  const { isLoaded, enterTransition, revealEpoch = 0 } = useChartStable();
  const { hoveredBarIndex } = useChartHover();
  const entries = useBarDepthEntries(dataKey);
  const stagger = useBarDepthStagger();
  const { posStops: glassStops, negStops: glassNegStops } = useGlassStops();
  const idPrefix = useId().replaceAll(/[^a-z0-9]/giu, "_");
  const glassId = `bdf-glass-${idPrefix}`;
  const glassIdNeg = `bdf-glass-neg-${idPrefix}`;

  return (
    <g data-slot="bar-depth-front" pointerEvents="none">
      <defs>
        <linearGradient id={glassId} x1="0" x2="0" y1="0" y2="1">
          {glassStops.map((stop) => (
            <stop
              key={`${stop.offset}-${stop.opacity}`}
              offset={stop.offset}
              stopColor={stop.color}
              stopOpacity={stop.opacity}
            />
          ))}
        </linearGradient>
        <linearGradient id={glassIdNeg} x1="0" x2="0" y1="0" y2="1">
          {glassNegStops.map((stop) => (
            <stop
              key={`${stop.offset}-${stop.opacity}`}
              offset={stop.offset}
              stopColor={stop.color}
              stopOpacity={stop.opacity}
            />
          ))}
        </linearGradient>
      </defs>

      {entries.map((e) => {
        const delay = e.dataIndex * stagger;

        const baseTransition = isLoaded
          ? { duration: 0.3, ease: "easeOut" as const }
          : transitionWithDelay(enterTransition, delay);

        const isFaded =
          hoveredBarIndex !== undefined &&
          hoveredBarIndex !== null &&
          hoveredBarIndex !== e.dataIndex;

        return (
          <motion.rect
            animate={{
              height: e.barHeight,
              opacity: isFaded ? BAR_FADED_OPACITY : 1,
              y: e.topY,
            }}
            fill={`url(#${e.isNegative ? glassIdNeg : glassId})`}
            // WARNING: seed `opacity` too; an SVG rect has no readable opacity for Motion to start from.
            initial={
              isLoaded ? false : { height: 0, opacity: 1, y: e.baselineY }
            }
            key={`${e.label}-${revealEpoch}-${isLoaded}`}
            transition={{ ...baseTransition, opacity: BAR_HOVER_TRANSITION }}
            width={e.bandWidth}
            x={e.bandX}
          />
        );
      })}
    </g>
  );
}

BarDepthFront.displayName = "BarDepthFront";

BarDepthFront.__isBarDepthLayer = true;

function buildBarSilhouettePath(e: BarDepthEntry) {
  const {
    bandX,
    bandWidth,
    topY,
    bottomY,
    depth,
    perspectiveRise,
    isRightOfCenter,
  } = e;

  if (depth <= 0) {
    return [
      `M ${bandX} ${topY}`,
      `L ${bandX + bandWidth} ${topY}`,
      `L ${bandX + bandWidth} ${bottomY}`,
      `L ${bandX} ${bottomY}`,
      "Z",
    ].join(" ");
  }

  if (isRightOfCenter) {
    return [
      `M ${bandX - depth} ${topY - perspectiveRise}`,
      `L ${bandX + bandWidth - depth} ${topY - perspectiveRise}`,
      `L ${bandX + bandWidth} ${topY}`,
      `L ${bandX + bandWidth} ${bottomY}`,
      `L ${bandX} ${bottomY}`,
      `L ${bandX - depth} ${bottomY - perspectiveRise}`,
      "Z",
    ].join(" ");
  }

  return [
    `M ${bandX} ${topY}`,
    `L ${bandX + depth} ${topY - perspectiveRise}`,
    `L ${bandX + bandWidth + depth} ${topY - perspectiveRise}`,
    `L ${bandX + bandWidth + depth} ${bottomY - perspectiveRise}`,
    `L ${bandX + bandWidth} ${bottomY}`,
    `L ${bandX} ${bottomY}`,
    "Z",
  ].join(" ");
}

export interface BarPulseProps {
  /** Index (in the data array) of the bar to pulse. */
  activeIndex?: number;
  /** Key in data for the bar value. Match the sibling `<Bar dataKey>`. */
  dataKey: string;
  /**
   * Suppress the sweep while keeping the bar's 3D + glass treatment.
   * @default false
   */
  pulsePaused?: boolean;
}

/**
 * Vertical wave that sweeps from a bar's root (baseline) toward its tip on a
 * continuous loop, painted across the bar's full 3D silhouette (front face +
 * lid + visible side). Reads as a heartbeat pulse flowing up the column for
 * positive bars and down for negative bars — useful for marking a live or
 * in-progress value without adding any fixed element.
 *
 * Select the bar via `activeIndex`. Set `pulsePaused` to freeze it. Place
 * AFTER `<BarDepthFront />` so the wave brightens on top of the glass.
 *
 * Performance: at most one clipped `<motion.rect>` with a single Y translate
 * per frame (no per-frame paint of gradient stops, no SVG filters).
 */
export function BarPulse({ dataKey, activeIndex, pulsePaused }: BarPulseProps) {
  const { isLoaded } = useChartStable();
  const { hoveredBarIndex } = useChartHover();
  const entries = useBarDepthEntries(dataKey, activeIndex);
  const idPrefix = useId().replaceAll(/[^a-z0-9]/giu, "_");

  const activeEntries = useMemo(
    () => entries.filter((e) => e.isActive),
    [entries]
  );

  if (activeEntries.length === 0 || pulsePaused === true) {
    return null;
  }

  if (!isLoaded) {
    return null;
  }

  return (
    <g data-slot="bar-pulse" pointerEvents="none">
      <defs>
        {activeEntries.flatMap((e) => {
          const safeId = e.label.replaceAll(/[^a-z0-9]/giu, "_");
          const clipId = `bar-pulse-clip-${idPrefix}-${safeId}`;
          const gradId = `bar-pulse-grad-${idPrefix}-${safeId}`;

          return [
            <clipPath id={clipId} key={`clip-${safeId}`}>
              <path d={buildBarSilhouettePath(e)} />
            </clipPath>,
            <linearGradient
              id={gradId}
              key={`grad-${safeId}`}
              x1="0"
              x2="0"
              y1="1"
              y2="0"
            >
              <stop
                offset="0%"
                stopColor="var(--color-white)"
                stopOpacity="0"
              />
              <stop
                offset="10%"
                stopColor="var(--color-white)"
                stopOpacity="0"
              />
              <stop
                offset="22%"
                stopColor="var(--color-white)"
                stopOpacity={PULSE_WAVE_PEAK_OPACITY * 0.18}
              />
              <stop
                offset="34%"
                stopColor="var(--color-white)"
                stopOpacity={PULSE_WAVE_PEAK_OPACITY * 0.5}
              />
              <stop
                offset="44%"
                stopColor="var(--color-white)"
                stopOpacity={PULSE_WAVE_PEAK_OPACITY * 0.85}
              />
              <stop
                offset="50%"
                stopColor="var(--color-white)"
                stopOpacity={PULSE_WAVE_PEAK_OPACITY}
              />
              <stop
                offset="56%"
                stopColor="var(--color-white)"
                stopOpacity={PULSE_WAVE_PEAK_OPACITY * 0.85}
              />
              <stop
                offset="66%"
                stopColor="var(--color-white)"
                stopOpacity={PULSE_WAVE_PEAK_OPACITY * 0.5}
              />
              <stop
                offset="78%"
                stopColor="var(--color-white)"
                stopOpacity={PULSE_WAVE_PEAK_OPACITY * 0.18}
              />
              <stop
                offset="90%"
                stopColor="var(--color-white)"
                stopOpacity="0"
              />
              <stop
                offset="100%"
                stopColor="var(--color-white)"
                stopOpacity="0"
              />
            </linearGradient>,
          ];
        })}
      </defs>

      {activeEntries.map((e) => {
        const safeId = e.label.replaceAll(/[^a-z0-9]/giu, "_");
        const clipId = `bar-pulse-clip-${idPrefix}-${safeId}`;
        const gradId = `bar-pulse-grad-${idPrefix}-${safeId}`;

        const waveHeight = Math.max(
          e.barHeight * PULSE_WAVE_HEIGHT_RATIO,
          PULSE_WAVE_HEIGHT_MIN_PX
        );

        const yAboveLid = e.topY - e.perspectiveRise - waveHeight;
        const yBelowFloor = e.bottomY;
        const yStart = e.isNegative ? yAboveLid : yBelowFloor;
        const yEnd = e.isNegative ? yBelowFloor : yAboveLid;

        const isFaded =
          hoveredBarIndex !== undefined &&
          hoveredBarIndex !== null &&
          hoveredBarIndex !== e.dataIndex;

        return (
          <motion.g
            animate={{ opacity: isFaded ? BAR_FADED_OPACITY : 1 }}
            clipPath={`url(#${clipId})`}
            initial={false}
            key={e.label}
            transition={BAR_HOVER_TRANSITION}
          >
            <motion.rect
              animate={{ y: yEnd }}
              fill={`url(#${gradId})`}
              height={waveHeight}
              initial={{ y: yStart }}
              transition={{
                duration: PULSE_WAVE_DURATION_S,
                ease: "easeInOut",
                repeat: Number.POSITIVE_INFINITY,
                repeatType: "loop",
              }}
              width={e.bandWidth + 2 * e.depth + 2}
              x={e.bandX - e.depth - 1}
            />
          </motion.g>
        );
      })}
    </g>
  );
}

BarPulse.displayName = "BarPulse";

BarPulse.__isBarDepthLayer = true;

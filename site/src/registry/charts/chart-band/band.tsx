"use client";

import type { CurveFactory } from "d3-shape";
import type { ReactNode } from "react";
import type { PatternPresetId } from "../chart-patterns/pattern-preset";
import type { BandFadeEdges, BandFadeStop } from "./band-geometry";

import { useId, useMemo } from "react";

import { curveLinear, curveNatural } from "d3-shape";

import {
  chartCssVars,
  useChartStable,
  useYScale,
} from "../chart-core/chart-context";
import { renderPatternPreset } from "../chart-patterns/pattern-preset";
import {
  bandAreaPath,
  bandEdgePath,
  bandFadeStops,
  bandPixelExtent,
  resolveBandFadeSides,
} from "./band-geometry";
import { useAnimatedBand } from "./use-animated-band";

export type BandFillType = "solid" | "gradient" | "pattern";

export interface BandStrokeProps {
  /** Edge stroke colour. @default Band stroke ?? fill */
  stroke?: string;
  /** Edge dash pattern. @default Band strokeDasharray */
  strokeDasharray?: string;
  /** Edge stroke opacity. @default Band strokeOpacity */
  strokeOpacity?: number;
  /** Edge stroke width. @default Band strokeWidth */
  strokeWidth?: number;
}

export interface BandProps {
  /** Class on the band's `<g>` @default "chart-band" */
  className?: string;
  /** Curve function (same default as `Line`). @default curveNatural */
  curve?: CurveFactory;
  /**
   * Fade fill and strokes to transparent at the given sides. Horizontal fades
   * span the plot width; vertical fades span the band's own pixel extent.
   * @default false
   */
  fadeEdges?: BandFadeEdges;
  /** Fraction (0–0.5) of the width / height each fade covers. @default 0.15 */
  fadeSize?: number;
  /** Band colour. @default var(--color-chart-1) */
  fill?: string;
  /** Solid opacity, or gradient opacity at the upper edge. @default 0.15 */
  fillOpacity?: number;
  /** Fill style @default "solid" */
  fillType?: BandFillType;
  /** Gradient opacity at the lower edge. @default 0 */
  gradientToOpacity?: number;
  /**
   * Tooltip row label. Falls back to the key when both edges share one key.
   * @default "lowerKey – upperKey"
   */
  label?: string;
  /** Data key for the band's lower edge. */
  lowerKey: string;
  /** `false` hides the bottom edge; an object overrides the shared stroke. */
  lowerStroke?: BandStrokeProps | false;
  /** Pattern preset when `fillType` is `"pattern"`. @default "diagonal" */
  pattern?: PatternPresetId;
  /** Pattern stroke or tile color @default fill */
  patternColor?: string;
  /** Opacity applied to the pattern fill. @default 1 */
  patternOpacity?: number;
  /** Pattern tile scale */
  patternScale?: number;
  /** Line stroke width for line-based patterns */
  patternStrokeWidth?: number;
  /**
   * Add a `low – high` row (and dots on both edges) to `ChartTooltip`.
   * @default true
   */
  showInTooltip?: boolean;
  /** Shared edge stroke colour. @default fill */
  stroke?: string;
  /** Edge dash pattern. Omit for a solid line. */
  strokeDasharray?: string;
  /** Shared edge stroke opacity @default 1 */
  strokeOpacity?: number;
  /** Shared edge stroke width (`0` hides both edges) @default 1 */
  strokeWidth?: number;
  /** Data key for the band's upper edge. */
  upperKey: string;
  /** `false` hides the top edge; an object overrides the shared stroke. */
  upperStroke?: BandStrokeProps | false;
  /** Y-scale group id. @default "left" */
  yAxisId?: string;
}

interface ResolvedBandStroke {
  stroke: string;
  strokeDasharray?: string;
  strokeOpacity: number;
  strokeWidth: number;
}

function resolveEdgeStroke(
  override: BandStrokeProps | false | undefined,
  base: ResolvedBandStroke
) {
  if (override === false) {
    return null;
  }

  const resolved: ResolvedBandStroke = {
    stroke: override?.stroke ?? base.stroke,
    strokeDasharray: override?.strokeDasharray ?? base.strokeDasharray,
    strokeOpacity: override?.strokeOpacity ?? base.strokeOpacity,
    strokeWidth: override?.strokeWidth ?? base.strokeWidth,
  };

  return resolved.strokeWidth > 0 ? resolved : null;
}

function FadeMaskStops({ stops }: { stops: BandFadeStop[] }) {
  return stops.map((stop, index) => (
    <stop
      key={index}
      offset={stop.offset}
      stopColor="var(--color-white)"
      stopOpacity={stop.opacity}
    />
  ));
}

function isBandVisiblePhase(phase: string) {
  return phase === "revealing" || phase === "ready" || phase === "exitingReady";
}

function BandEdge({ d, edge }: { d: string; edge: ResolvedBandStroke | null }) {
  return edge ? (
    <path
      d={d}
      fill="none"
      stroke={edge.stroke}
      strokeDasharray={edge.strokeDasharray}
      strokeLinecap="round"
      strokeOpacity={edge.strokeOpacity}
      strokeWidth={edge.strokeWidth}
    />
  ) : null;
}

function BandFade({
  children,
  extent,
  fadeEdges = false,
  fadeSize = 0.15,
  id,
}: Pick<BandProps, "fadeEdges" | "fadeSize"> & {
  children: ReactNode;
  extent: ReturnType<typeof bandPixelExtent>;
  id: string;
}) {
  const { innerHeight, innerWidth } = useChartStable();
  const hMaskId = `chart-band-fade-x-${id}`;
  const vMaskId = `chart-band-fade-y-${id}`;
  const fadeSides = resolveBandFadeSides(fadeEdges);
  const fadeX = fadeSides.horizontal && innerWidth > 0;
  const fadeYExtent = fadeSides.vertical ? extent : null;

  const maskRect = {
    height: innerHeight * 3,
    width: innerWidth * 3,
    x: -innerWidth,
    y: -innerHeight,
  };

  const maskRegion = { ...maskRect, maskUnits: "userSpaceOnUse" as const };

  return (
    <>
      <defs>
        {fadeX ? (
          <>
            <linearGradient
              gradientUnits="userSpaceOnUse"
              id={`${hMaskId}-gradient`}
              x1={0}
              x2={innerWidth}
              y1={0}
              y2={0}
            >
              <FadeMaskStops
                stops={bandFadeStops(fadeSides.left, fadeSides.right, fadeSize)}
              />
            </linearGradient>
            <mask id={hMaskId} {...maskRegion}>
              <rect fill={`url(#${hMaskId}-gradient)`} {...maskRect} />
            </mask>
          </>
        ) : null}
        {fadeYExtent ? (
          <>
            <linearGradient
              gradientUnits="userSpaceOnUse"
              id={`${vMaskId}-gradient`}
              x1={0}
              x2={0}
              y1={fadeYExtent.top}
              y2={fadeYExtent.bottom}
            >
              <FadeMaskStops
                stops={bandFadeStops(fadeSides.top, fadeSides.bottom, fadeSize)}
              />
            </linearGradient>
            <mask id={vMaskId} {...maskRegion}>
              <rect fill={`url(#${vMaskId}-gradient)`} {...maskRect} />
            </mask>
          </>
        ) : null}
      </defs>
      <g mask={fadeX ? `url(#${hMaskId})` : undefined}>
        <g mask={fadeYExtent ? `url(#${vMaskId})` : undefined}>{children}</g>
      </g>
    </>
  );
}

export function Band({
  upperKey,
  lowerKey,
  yAxisId,
  curve = curveNatural,
  fill = chartCssVars.linePrimary,
  fillType = "solid",
  fillOpacity = 0.15,
  gradientToOpacity = 0,
  pattern = "diagonal",
  patternColor,
  patternScale,
  patternStrokeWidth,
  patternOpacity = 1,
  stroke,
  strokeWidth = 1,
  strokeDasharray,
  strokeOpacity = 1,
  upperStroke,
  lowerStroke,
  fadeEdges,
  fadeSize,
  className,
}: BandProps) {
  const {
    renderData,
    xScale,
    innerWidth,
    xAccessor,
    chartPhase,
    yDomainTweenDuration,
  } = useChartStable();

  const yScale = useYScale(yAxisId);

  const displayed = useAnimatedBand({
    chartPhase,
    curve,
    durationMs: yDomainTweenDuration,
    enabled: chartPhase === "ready",
    innerWidth,
    lowerKey,
    renderData,
    upperKey,
    xAccessor,
    xScale,
    yScale,
  });

  const { segments, polyline } = displayed;

  const paths = useMemo(() => {
    const pathCurve = polyline ? curveLinear : curve;

    return {
      area: bandAreaPath(segments, pathCurve),
      extent: bandPixelExtent(segments),
      lower: bandEdgePath(segments, "lower", pathCurve),
      upper: bandEdgePath(segments, "upper", pathCurve),
    };
  }, [segments, polyline, curve]);

  const uniqueId = useId().replaceAll(":", "");
  const gradientId = `chart-band-gradient-${uniqueId}`;
  const patternId = `chart-band-fill-${uniqueId}`;

  const usesPattern = fillType === "pattern" && pattern !== "none";

  const patternNode = useMemo<ReactNode>(() => {
    if (!usesPattern) {
      return null;
    }

    return renderPatternPreset(pattern, patternId, {
      color: patternColor ?? fill,
      scale: patternScale,
      strokeWidth: patternStrokeWidth,
    });
  }, [
    usesPattern,
    pattern,
    patternId,
    patternColor,
    fill,
    patternScale,
    patternStrokeWidth,
  ]);

  if (!isBandVisiblePhase(chartPhase) || paths.area === "") {
    return null;
  }

  const extent =
    paths.extent && paths.extent.bottom > paths.extent.top
      ? paths.extent
      : null;

  const usesGradient = fillType === "gradient" && extent !== null;

  const hasPattern = Boolean(patternNode);
  let areaFill = fill;
  let areaOpacity = fillOpacity;

  if (hasPattern) {
    areaFill = `url(#${patternId})`;
    areaOpacity = patternOpacity;
  } else if (usesGradient) {
    areaFill = `url(#${gradientId})`;
    areaOpacity = 1;
  }

  const baseStroke: ResolvedBandStroke = {
    stroke: stroke ?? fill,
    strokeDasharray,
    strokeOpacity,
    strokeWidth,
  };

  return (
    <g
      aria-hidden="true"
      className={className}
      data-slot="chart-band"
      pointerEvents="none"
    >
      <defs>
        {usesGradient ? (
          <linearGradient
            gradientUnits="userSpaceOnUse"
            id={gradientId}
            x1={0}
            x2={0}
            y1={extent.top}
            y2={extent.bottom}
          >
            <stop offset={0} stopColor={fill} stopOpacity={fillOpacity} />
            <stop offset={1} stopColor={fill} stopOpacity={gradientToOpacity} />
          </linearGradient>
        ) : null}
        {patternNode}
      </defs>
      <BandFade
        extent={extent}
        fadeEdges={fadeEdges}
        fadeSize={fadeSize}
        id={uniqueId}
      >
        <path d={paths.area} fill={areaFill} fillOpacity={areaOpacity} />
        <BandEdge
          d={paths.lower}
          edge={resolveEdgeStroke(lowerStroke, baseStroke)}
        />
        <BandEdge
          d={paths.upper}
          edge={resolveEdgeStroke(upperStroke, baseStroke)}
        />
      </BandFade>
    </g>
  );
}

Band.displayName = "Band";

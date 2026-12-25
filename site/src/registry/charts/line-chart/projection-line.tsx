"use client";

import type { CurveFactory } from "d3-shape";
import type {
  ProjectionCurveKind,
  ProjectionPoint,
} from "../time-series-chart/projection-utils";

import { useCallback, useId, useMemo } from "react";

import { curveLinear } from "d3-shape";

import { useChartStable, useYScale } from "../chart-core/chart-context";
import { linePath } from "../chart-core/line-path";
import { buildHorizontalTangentBezierPath } from "../time-series-chart/projection-utils";

export type ProjectionStrokeStyle = "solid" | "gradient";

export interface ProjectionLineProps {
  /** Class on the projection line group */
  className?: string;
  /** Advanced curve override (used when `curveKind` is omitted). */
  curve?: CurveFactory;
  /** Straight segment or horizontal-tangent S-curve. @default "linear" */
  curveKind?: ProjectionCurveKind;
  /** Projection path points — anchor (last data row) + horizon end. */
  data: ProjectionPoint[];
  /** Endpoint marker radius. @default 5 */
  endpointRadius?: number;
  /** Gradient end color when `strokeStyle` is gradient. @default var(--color-chart-5) */
  gradientEnd?: string;
  /** Gradient start color when `strokeStyle` is gradient. @default stroke */
  gradientStart?: string;
  /** Show horizon endpoint marker. @default true */
  showEndMarker?: boolean;
  /** Solid stroke color. @default var(--color-chart-3) */
  stroke?: string;
  /** Dash pattern. @default "6,4" */
  strokeDasharray?: string;
  /** Stroke opacity. @default 1 */
  strokeOpacity?: number;
  /** Solid or path-aligned gradient stroke. @default "solid" */
  strokeStyle?: ProjectionStrokeStyle;
  /** Stroke width. @default 2 */
  strokeWidth?: number;
  /** Y-scale group id. @default "left" */
  yAxisId?: string | number;
}

function resolveVisibleEndX(
  endX: number,
  innerWidth: number,
  endpointRadius: number,
  strokeWidth: number
) {
  const edgePadding = endpointRadius + strokeWidth * 0.5 + 1;

  return Math.min(endX, Math.max(0, innerWidth - edgePadding));
}

function renderProjectionStroke({
  bezierPath,
  curve,
  curveKind,
  data,
  getX,
  getY,
  linearPath,
  strokeProps,
}: {
  bezierPath: string | null;
  curve: CurveFactory | undefined;
  curveKind: ProjectionCurveKind;
  data: ProjectionPoint[];
  getX: (point: ProjectionPoint) => number;
  getY: (point: ProjectionPoint) => number;
  linearPath: string | null;
  strokeProps: {
    stroke: string;
    strokeDasharray: string;
    strokeLinecap: "round";
    strokeOpacity: number;
    strokeWidth: number;
  };
}) {
  let d: string;

  if (curveKind === "bezier" && bezierPath !== null && bezierPath !== "") {
    d = bezierPath;
  } else if (
    curveKind === "linear" &&
    linearPath !== null &&
    linearPath !== ""
  ) {
    d = linearPath;
  } else {
    d = linePath(data, { curve: curve ?? curveLinear, x: getX, y: getY });
  }

  return <path d={d} fill="none" {...strokeProps} />;
}

export function ProjectionLine({
  data,
  yAxisId,
  stroke = "var(--color-chart-3)",
  strokeStyle = "solid",
  gradientStart,
  gradientEnd = "var(--color-chart-5)",
  strokeWidth = 2,
  curveKind = "linear",
  curve,
  strokeDasharray = "6,4",
  strokeOpacity = 1,
  showEndMarker,
  endpointRadius = 5,
  className,
}: ProjectionLineProps) {
  const { xScale, chartPhase, innerWidth } = useChartStable();
  const yScale = useYScale(yAxisId);
  const gradientId = useId().replaceAll(":", "");
  const showMarker = showEndMarker ?? true;
  const resolvedGradientStart = gradientStart ?? stroke;

  const getX = useCallback(
    (point: ProjectionPoint) => xScale(point.date) ?? 0,
    [xScale]
  );

  const getY = useCallback(
    (point: ProjectionPoint) => yScale(point.value) ?? 0,
    [yScale]
  );

  const [startPoint] = data;
  const endPoint = data.at(-1);

  const geometry = useMemo(() => {
    if (!(startPoint && endPoint)) {
      return null;
    }

    const startX = getX(startPoint);
    const startY = getY(startPoint);
    const endX = getX(endPoint);
    const endY = getY(endPoint);

    const visibleEndX = resolveVisibleEndX(
      endX,
      innerWidth,
      showMarker ? endpointRadius : 0,
      strokeWidth
    );

    return { endY, startX, startY, visibleEndX };
  }, [
    endPoint,
    endpointRadius,
    getX,
    getY,
    innerWidth,
    showMarker,
    startPoint,
    strokeWidth,
  ]);

  const bezierPath = useMemo(() => {
    if (curveKind !== "bezier" || !geometry) {
      return null;
    }

    return buildHorizontalTangentBezierPath(
      geometry.startX,
      geometry.startY,
      geometry.visibleEndX,
      geometry.endY
    );
  }, [curveKind, geometry]);

  const linearPath = useMemo(() => {
    if (curveKind !== "linear" || !geometry) {
      return null;
    }

    return `M ${geometry.startX},${geometry.startY} L ${geometry.visibleEndX},${geometry.endY}`;
  }, [curveKind, geometry]);

  const showStroke =
    chartPhase === "revealing" ||
    chartPhase === "ready" ||
    chartPhase === "exitingReady";

  if (data.length < 2 || !geometry) {
    return null;
  }

  const resolvedStroke =
    geometry !== null && strokeStyle === "gradient"
      ? `url(#${gradientId})`
      : stroke;

  const strokeProps = {
    stroke: showStroke ? resolvedStroke : "transparent",
    strokeDasharray,
    strokeLinecap: "round" as const,
    strokeOpacity,
    strokeWidth,
  };

  return (
    <g className={className} data-slot="chart-projection-line">
      {geometry !== null && strokeStyle === "gradient" ? (
        <defs>
          <linearGradient
            gradientUnits="userSpaceOnUse"
            id={gradientId}
            x1={geometry.startX}
            x2={geometry.visibleEndX}
            y1={geometry.startY}
            y2={geometry.endY}
          >
            <stop offset="0%" stopColor={resolvedGradientStart} />
            <stop offset="100%" stopColor={gradientEnd} />
          </linearGradient>
        </defs>
      ) : null}
      {renderProjectionStroke({
        bezierPath,
        curve,
        curveKind,
        data,
        getX,
        getY,
        linearPath,
        strokeProps,
      })}
    </g>
  );
}

ProjectionLine.displayName = "ProjectionLine";

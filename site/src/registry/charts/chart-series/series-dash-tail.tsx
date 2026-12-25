"use client";

import type { RefObject } from "react";
import type { ChartDatum } from "../chart-utils/chart-data";

import { memo, useEffect, useId, useMemo, useState } from "react";

interface SeriesDashTailOverlayProps {
  dashArray: string;
  dashFromIndex?: number;
  data: ChartDatum[];
  innerHeight: number;
  innerWidth: number;
  pathD: string | null;
  pathLength: number;
  stroke: string;
  strokeWidth: number;
  xAccessor: (datum: ChartDatum) => Date | number;
  xScale: (value: Date | number) => number | undefined;
}

function DashTailStroke({
  pathD,
  pathLength,
  dashStartLength,
  dashStartX,
  innerWidth,
  innerHeight,
  stroke,
  strokeWidth,
  dashArray,
}: DashTailStrokeProps) {
  const clipPathId = useId().replaceAll(":", "");

  if (
    pathD === null ||
    pathD === "" ||
    pathLength <= 0 ||
    dashStartLength >= pathLength
  ) {
    return null;
  }

  const pad = strokeWidth * 2;
  const tailWidth = Math.max(0, innerWidth - dashStartX + pad);

  return (
    <>
      <defs>
        <clipPath id={clipPathId}>
          <rect
            height={innerHeight + pad}
            width={tailWidth}
            x={dashStartX - strokeWidth}
            y={-strokeWidth}
          />
        </clipPath>
      </defs>
      <path
        d={pathD}
        fill="none"
        stroke={stroke}
        strokeDasharray={`${dashStartLength} ${Math.max(1, pathLength - dashStartLength)}`}
        strokeLinecap="round"
        strokeWidth={strokeWidth}
      />
      <path
        clipPath={`url(#${clipPathId})`}
        d={pathD}
        fill="none"
        stroke={stroke}
        strokeDasharray={dashArray}
        strokeLinecap="round"
        strokeWidth={strokeWidth}
      />
    </>
  );
}

export function resolveDashTailBounds(
  dashFromIndex: number | undefined,
  dataLength: number
) {
  return (
    dashFromIndex !== undefined &&
    dashFromIndex >= 0 &&
    dashFromIndex < dataLength - 1
  );
}

function resolveDashStartX(
  data: ChartDatum[],
  dashFromIndex: number,
  xScale: (value: Date | number) => number | undefined,
  xAccessor: (datum: ChartDatum) => Date | number
) {
  const dashFromPoint = data[dashFromIndex];

  if (!dashFromPoint) {
    return 0;
  }

  return xScale(xAccessor(dashFromPoint)) ?? 0;
}

function SeriesDashTailOverlayImpl({
  dashFromIndex,
  dashArray,
  data,
  pathD,
  pathLength,
  innerWidth,
  innerHeight,
  stroke,
  strokeWidth,
  xScale,
  xAccessor,
}: SeriesDashTailOverlayProps) {
  const hasDashTail = resolveDashTailBounds(dashFromIndex, data.length);

  const dashStartX = useMemo(() => {
    if (!hasDashTail || dashFromIndex === undefined) {
      return 0;
    }

    return resolveDashStartX(data, dashFromIndex, xScale, xAccessor);
  }, [hasDashTail, dashFromIndex, data, xScale, xAccessor]);

  const dashStartLength = useMemo(() => {
    if (!hasDashTail || dashFromIndex === undefined || pathLength <= 0) {
      return 0;
    }

    return (dashFromIndex / Math.max(1, data.length - 1)) * pathLength;
  }, [hasDashTail, dashFromIndex, data.length, pathLength]);

  if (!hasDashTail || dashFromIndex === undefined || pathLength <= 0) {
    return null;
  }

  return (
    <DashTailStroke
      dashArray={dashArray}
      dashStartLength={dashStartLength}
      dashStartX={dashStartX}
      innerHeight={innerHeight}
      innerWidth={innerWidth}
      pathD={pathD}
      pathLength={pathLength}
      stroke={stroke}
      strokeWidth={strokeWidth}
    />
  );
}

export const SeriesDashTailOverlay = memo(SeriesDashTailOverlayImpl);

interface DashTailStrokeProps {
  dashArray: string;
  dashStartLength: number;
  dashStartX: number;
  innerHeight: number;
  innerWidth: number;
  pathD: string | null;
  pathLength: number;
  stroke: string;
  strokeWidth: number;
}

interface PathStrokeMetrics {
  pathD: string | null;
  pathLength: number;
}

const EMPTY_METRICS: PathStrokeMetrics = { pathD: null, pathLength: 0 };

/**
 * Caller passes the references that drive the rendered path (renderData,
 * innerWidth, etc.) as `deps`. A stringified summary like
 * `${renderData.length}:${innerWidth}` is *not* safe here — same-length
 * in-place mutations of `renderData` keep the summary identical, so the
 * effect would never re-fire and `pathD`/`pathLength` would stay frozen on
 * the previous geometry (the area fill repaints from `renderData` directly
 * and would diverge from the stroke).
 */
export function usePathStrokeMetrics(
  pathRef: RefObject<SVGPathElement | null>,
  deps: readonly unknown[]
) {
  const [metrics, setMetrics] = useState<PathStrokeMetrics>(EMPTY_METRICS);

  // oxlint-disable-next-line react-hooks/exhaustive-deps -- callers list what changes the path, this effect only reads the result
  useEffect(() => {
    const path = pathRef.current;

    if (!path) {
      return;
    }

    const d = path.getAttribute("d");
    const len = d !== null && d !== "" ? path.getTotalLength() : 0;
    setMetrics((prev) =>
      prev.pathD === d && prev.pathLength === len
        ? prev
        : { pathD: d, pathLength: len }
    );
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- see above
  }, deps);

  return metrics;
}

"use client";

import type { ReactNode } from "react";
import type {
  LineConfig,
  Margin,
  TooltipData,
} from "../chart-core/chart-context";
import type { ChartDatum } from "../chart-utils/chart-data";
import type { LiveLineProps } from "./live-line";

import {
  isValidElement,
  memo,
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { cn } from "cn";
import { bisector } from "d3-array";
import { scaleLinear, scaleTime } from "d3-scale";

import { ChartProvider } from "../chart-core/chart-context";
import { DEFAULT_CHART_LIFECYCLE } from "../chart-core/chart-phase";
import { extractReferenceAreaConfigs } from "../chart-core/reference-area-config";
import { wrapSingleYScale } from "../chart-core/y-axis-scales";
import {
  partitionChartChildren,
  toChildList,
} from "../chart-utils/chart-children";
import { toDate } from "../chart-utils/chart-data";
import { hmsTimeFmt } from "../chart-utils/formatters";
import { localPoint } from "../chart-utils/local-point";
import { ParentSize } from "../chart-utils/parent-size";

export interface LiveLinePoint {
  /** Unix time in seconds */
  time: number;
  /** Y-axis value */
  value: number;
}

export interface LiveLineChartProps {
  /** Child components (LiveLine, Grid, ChartTooltip, LiveXAxis, LiveYAxis, etc.) */
  children: ReactNode;
  /** Additional class name for the container */
  className?: string;
  /** Streaming data — array of { time: unixSeconds, value } */
  data: LiveLinePoint[];
  /** Key used for the value field in context data. @default "value" */
  dataKey?: string;
  /** Tight Y-axis. @default false */
  exaggerate?: boolean;
  /** Interpolation speed (0–1). @default 0.08 */
  lerpSpeed?: number;
  /** Chart margins */
  margin?: Partial<Margin>;
  /** Leading offset in X-tick units (0 = now at right edge). @default 0 */
  nowOffsetUnits?: number;
  /** Number of X-axis ticks (used to compute leading offset). @default 5 */
  numXTicks?: number;
  /** Freeze chart scrolling. @default false */
  paused?: boolean;
  /** Inline container styles */
  style?: React.CSSProperties;
  /** Latest value (smoothly interpolated to) */
  value: number;
  /** Visible time window in seconds. @default 30 */
  window?: number;
}

const LERP_SPEED = 0.08;
const DEFAULT_MARGIN: Margin = { bottom: 32, left: 16, right: 16, top: 24 };

const LIVE_FRAME_COMMIT_MS = 32;

interface AnimFrame {
  displayValue: number;
  now: number;
  yMax: number;
  yMin: number;
}

function computeTargetRange(
  data: LiveLinePoint[],
  value: number,
  exaggerate: boolean
) {
  if (data.length === 0) {
    return { yMax: 100, yMin: 0 };
  }

  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;

  for (const d of data) {
    if (d.value < min) {
      min = d.value;
    }

    if (d.value > max) {
      max = d.value;
    }
  }

  if (value < min) {
    min = value;
  }

  if (value > max) {
    max = value;
  }

  const rawRange = max - min;
  const paddingFactor = exaggerate ? 0.03 : 0.15;
  const rangePad = rawRange * paddingFactor || (exaggerate ? 0.04 : 10);

  return { yMax: max + rangePad, yMin: min - rangePad };
}

function nextAnimFrame(
  prev: AnimFrame,
  targetRange: { yMin: number; yMax: number },
  targetValue: number,
  speed: number,
  isPaused: boolean
) {
  const nextNow = isPaused ? prev.now : Date.now();

  const nextYMin =
    targetRange.yMin < prev.yMin
      ? targetRange.yMin
      : prev.yMin + (targetRange.yMin - prev.yMin) * speed;

  const nextYMax =
    targetRange.yMax > prev.yMax
      ? targetRange.yMax
      : prev.yMax + (targetRange.yMax - prev.yMax) * speed;

  const nextValue =
    prev.displayValue + (targetValue - prev.displayValue) * speed;

  return {
    displayValue: nextValue,
    now: nextNow,
    yMax: nextYMax,
    yMin: nextYMin,
  };
}

function interpolateAtTime(points: LiveLinePoint[], timeSec: number) {
  const firstPt = points.at(0);
  const lastPt = points.at(-1);

  if (!(firstPt && lastPt)) {
    return null;
  }

  if (timeSec <= firstPt.time) {
    return firstPt.value;
  }

  if (timeSec >= lastPt.time) {
    return lastPt.value;
  }

  let lo = 0;
  let hi = points.length - 1;

  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    const midPt = points[mid];

    if (midPt && midPt.time <= timeSec) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const p1 = points[lo];

  if (!p1) {
    return null;
  }

  const p2 = points[hi];

  if (!p2) {
    return null;
  }

  const dt = p2.time - p1.time;

  if (dt === 0) {
    return p1.value;
  }

  const t = (timeSec - p1.time) / dt;

  return p1.value + (p2.value - p1.value) * t;
}

const bisectTime = bisector<LiveLinePoint, number>((d) => d.time);

function extractLiveLineConfigs(children: ReactNode) {
  const configs: LineConfig[] = [];

  for (const child of toChildList(children)) {
    if (!isValidElement<Partial<LiveLineProps>>(child)) {
      continue;
    }

    const { props } = child;

    if (props.dataKey !== undefined && props.dataKey !== "") {
      configs.push({
        dataKey: props.dataKey,
        stroke: props.stroke ?? "var(--color-chart-1)",
        strokeWidth: props.strokeWidth ?? 2,
      });
    }
  }

  return configs;
}

function liveTooltipKey(tooltip: TooltipData | null, dataKey: string) {
  if (!tooltip) {
    return null;
  }

  return `${Math.round(tooltip.x)}:${Math.round(tooltip.yPositions[dataKey] ?? 0)}`;
}

function resolveLiveTooltip(
  cursorX: number | null,
  innerWidth: number,
  innerHeight: number,
  frame: AnimFrame,
  leadingMs: number,
  windowMs: number,
  xTickUnitMs: number,
  data: LiveLinePoint[],
  dataKey: string
) {
  if (cursorX === null || innerWidth <= 0 || innerHeight <= 0) {
    return null;
  }

  const domainEndMs = frame.now + leadingMs;

  const xScaleNext = scaleTime()
    .domain([new Date(domainEndMs - windowMs), new Date(domainEndMs)])
    .range([0, innerWidth]);

  const yScaleNext = scaleLinear()
    .domain([frame.yMin, frame.yMax])
    .nice()
    .range([innerHeight, 0]);

  const timeMs = xScaleNext.invert(cursorX).getTime();
  const timeSec = timeMs / 1000;
  const visible = data.filter((p) => p.time >= (domainEndMs - windowMs) / 1000);
  visible.push(
    { time: frame.now / 1000, value: frame.displayValue },
    {
      time: (frame.now + xTickUnitMs) / 1000,
      value: frame.displayValue,
    }
  );
  const val = interpolateAtTime(visible, timeSec);

  if (val === null) {
    return null;
  }

  return {
    index: 0,
    point: { date: new Date(timeMs), [dataKey]: val },
    x: cursorX,
    yPositions: { [dataKey]: yScaleNext(val) ?? 0 },
  };
}

function shouldCommitLiveUpdates(
  now: number,
  lastFrameCommit: number,
  tooltipKey: string | null,
  lastTooltipKey: string | null
) {
  const commitFrame = now - lastFrameCommit >= LIVE_FRAME_COMMIT_MS;
  const commitTooltip = tooltipKey !== lastTooltipKey;

  return { commitFrame, commitTooltip };
}

interface InnerProps {
  children: ReactNode;
  containerRef: React.RefObject<HTMLDivElement | null>;
  data: LiveLinePoint[];
  dataKey: string;
  exaggerate: boolean;
  height: number;
  lerpSpeed: number;
  margin: Margin;
  nowOffsetUnits: number;
  numXTicks: number;
  paused: boolean;
  value: number;
  width: number;
  windowSecs: number;
}

function LiveLineChartInner(props: InnerProps) {
  const { width, height, margin } = props;
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  if (innerWidth <= 0 || innerHeight <= 0) {
    return null;
  }

  return <LiveLineChartCore {...props} />;
}

const LiveLineChartCore = memo(
  ({
    data,
    value,
    dataKey,
    windowSecs,
    numXTicks,
    nowOffsetUnits,
    exaggerate,
    lerpSpeed,
    margin,
    paused,
    width,
    height,
    containerRef,
    children,
  }: InnerProps) => {
    const windowMs = windowSecs * 1000;
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const [frame, setFrame] = useState<AnimFrame>(() => ({
      displayValue: value,
      now: Date.now(),
      yMax: 100,
      yMin: 0,
    }));

    const animRef = useRef<AnimFrame>(frame);

    const pausedRef = useRef(paused);
    const dataRef = useRef(data);
    const dataKeyRef = useRef(dataKey);

    // WARNING: sync these after commit; the animation loop reads them outside of React.
    useEffect(() => {
      pausedRef.current = paused;
      dataRef.current = data;
      dataKeyRef.current = dataKey;
    }, [paused, data, dataKey]);

    const targetRange = useMemo(
      () => computeTargetRange(data, value, exaggerate),
      [data, value, exaggerate]
    );

    const lines = useMemo(() => extractLiveLineConfigs(children), [children]);

    const xTickUnitMs = windowMs / (numXTicks - 1);
    const leadingMs = nowOffsetUnits * xTickUnitMs;

    const cursorXRef = useRef<number | null>(null);
    const [tooltipData, setTooltipData] = useState<TooltipData | null>(null);
    const lastFrameCommitRef = useRef(0);
    const lastTooltipKeyRef = useRef<string | null>(null);

    useEffect(() => {
      let raf: number;

      const tick = () => {
        const next = nextAnimFrame(
          animRef.current,
          targetRange,
          value,
          lerpSpeed,
          pausedRef.current
        );

        animRef.current = next;

        const nextTooltip = resolveLiveTooltip(
          cursorXRef.current,
          innerWidth,
          innerHeight,
          next,
          leadingMs,
          windowMs,
          xTickUnitMs,
          dataRef.current,
          dataKeyRef.current
        );

        const now = performance.now();
        const tooltipKey = liveTooltipKey(nextTooltip, dataKeyRef.current);

        const { commitFrame, commitTooltip } = shouldCommitLiveUpdates(
          now,
          lastFrameCommitRef.current,
          tooltipKey,
          lastTooltipKeyRef.current
        );

        if (!(commitFrame || commitTooltip)) {
          raf = requestAnimationFrame(tick);

          return;
        }

        if (commitFrame) {
          lastFrameCommitRef.current = now;
        }

        if (commitTooltip) {
          lastTooltipKeyRef.current = tooltipKey;
        }

        startTransition(() => {
          if (commitFrame) {
            setFrame(next);
          }

          if (commitTooltip) {
            setTooltipData(nextTooltip);
          }
        });

        raf = requestAnimationFrame(tick);
      };

      raf = requestAnimationFrame(tick);

      return () => {
        cancelAnimationFrame(raf);
      };
    }, [
      targetRange,
      value,
      lerpSpeed,
      leadingMs,
      windowMs,
      xTickUnitMs,
      innerWidth,
      innerHeight,
    ]);

    const domainEndMs = frame.now + leadingMs;

    const xScale = useMemo(
      () =>
        scaleTime()
          .domain([new Date(domainEndMs - windowMs), new Date(domainEndMs)])
          .range([0, innerWidth]),
      [domainEndMs, windowMs, innerWidth]
    );

    const yScale = useMemo(
      () =>
        scaleLinear()
          .domain([frame.yMin, frame.yMax])
          .nice()
          .range([innerHeight, 0]),
      [frame.yMin, frame.yMax, innerHeight]
    );

    const contextData = useMemo(() => {
      const windowStart = domainEndMs - windowMs;
      let startIdx = bisectTime.left(data, windowStart / 1000, 0);

      if (startIdx > 0) {
        startIdx -= 1;
      }

      const sliced = data.slice(startIdx);

      const records: ChartDatum[] = sliced.map((p) => ({
        date: new Date(p.time * 1000),
        [dataKey]: p.value,
      }));

      records.push(
        {
          date: new Date(frame.now),
          [dataKey]: frame.displayValue,
        },
        {
          date: new Date(frame.now + xTickUnitMs),
          [dataKey]: frame.displayValue,
        }
      );

      return records;
    }, [
      data,
      frame.now,
      frame.displayValue,
      domainEndMs,
      windowMs,
      dataKey,
      xTickUnitMs,
    ]);

    const xAccessor = useCallback((d: ChartDatum) => toDate(d.date), []);

    const handleMouseMove = useCallback(
      (event: React.MouseEvent<SVGGElement>) => {
        const coords = localPoint(event);

        if (!coords) {
          return;
        }

        const x = coords.x - margin.left;
        cursorXRef.current = x >= 0 && x <= innerWidth ? x : null;
      },
      [margin.left, innerWidth]
    );

    const handleMouseLeave = useCallback(() => {
      cursorXRef.current = null;
      lastTooltipKeyRef.current = null;
      setTooltipData(null);
    }, []);

    const dateLabels = useMemo(
      () => contextData.map((d) => hmsTimeFmt.format(xAccessor(d))),
      [contextData, xAccessor]
    );

    const columnWidth = useMemo(() => {
      if (contextData.length < 2) {
        return 0;
      }

      return innerWidth / (contextData.length - 1);
    }, [innerWidth, contextData.length]);

    const layers = useMemo(() => partitionChartChildren(children), [children]);

    const referenceAreas = useMemo(
      () => extractReferenceAreaConfigs(children),
      [children]
    );

    const contextValue = {
      ...DEFAULT_CHART_LIFECYCLE,
      animationDuration: 0,
      columnWidth,
      containerRef,
      data: contextData,
      dateLabels,
      height,
      innerHeight,
      innerWidth,
      isLoaded: true,
      lines,
      margin,
      referenceAreas,
      renderData: contextData,
      setTooltipData,
      tooltipData,
      width,
      xAccessor,
      xScale,
      yScale,
      yScales: wrapSingleYScale(yScale),
    };

    return (
      <ChartProvider value={contextValue}>
        <svg
          aria-hidden="true"
          className="overflow-visible"
          height={height}
          width={width}
        >
          {layers.defs.length > 0 && <defs>{layers.defs}</defs>}
          <g
            onMouseLeave={handleMouseLeave}
            onMouseMove={handleMouseMove}
            className="cursor-crosshair"
            transform={`translate(${margin.left},${margin.top})`}
          >
            <rect
              fill="transparent"
              height={innerHeight}
              width={innerWidth}
              x={0}
              y={0}
            />
            {layers.clipExcluded}
            {layers.underlay}
            {layers.series}
            {layers.postOverlay}
          </g>
        </svg>
      </ChartProvider>
    );
  }
);

LiveLineChartCore.displayName = "LiveLineChartCore";

export function LiveLineChart({
  data,
  value,
  dataKey = "value",
  window: windowSecs = 30,
  numXTicks = 5,
  nowOffsetUnits = 0,
  exaggerate = false,
  lerpSpeed = LERP_SPEED,
  margin: marginProp,
  paused = false,
  children,
  className,
  style,
}: LiveLineChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const margin = { ...DEFAULT_MARGIN, ...marginProp };

  return (
    <div
      className={cn("relative h-75 w-full touch-none", className)}
      ref={containerRef}
      style={{ ...style }}
    >
      <ParentSize debounceTime={10}>
        {({ width, height }) => (
          <LiveLineChartInner
            containerRef={containerRef}
            data={data}
            dataKey={dataKey}
            exaggerate={exaggerate}
            height={height}
            lerpSpeed={lerpSpeed}
            margin={margin}
            nowOffsetUnits={nowOffsetUnits}
            numXTicks={numXTicks}
            paused={paused}
            value={value}
            width={width}
            windowSecs={windowSecs}
          >
            {children}
          </LiveLineChartInner>
        )}
      </ParentSize>
    </div>
  );
}

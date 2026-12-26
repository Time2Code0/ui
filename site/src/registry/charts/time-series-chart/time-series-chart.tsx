"use client";

import type { Transition } from "motion/react";
import type { CSSProperties, ReactNode } from "react";
import type { LineConfig, Margin } from "../chart-core/chart-context";
import type { ChartPhase, ChartStatus } from "../chart-core/chart-phase";
import type { ReferenceAreaConfig } from "../chart-core/reference-area-config";
import type { ChartDatum } from "../chart-utils/chart-data";

import {
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { cn } from "cn";
import { extent } from "d3-array";
import { scaleLinear, scaleTime } from "d3-scale";

import { ChartProvider } from "../chart-core/chart-context";
import {
  DEFAULT_CHART_STATUS,
  DEFAULT_Y_DOMAIN_TWEEN_MS,
  isChartInteractionPhase,
  resolveRestingChartPhase,
} from "../chart-core/chart-phase";
import {
  extractReferenceAreaConfigs,
  ReferenceAreaRegistrationContext,
} from "../chart-core/reference-area-config";
import { useChartInteraction } from "../chart-core/use-chart-interaction";
import {
  buildYScalesFromDomains,
  DEFAULT_Y_AXIS_ID,
  getPrimaryYScale,
  groupLinesByYAxisId,
} from "../chart-core/y-axis-scales";
import {
  computeYDomainsByAxis,
  resolveTimeSeriesYDomain,
} from "../chart-core/y-domain-utils";
import { ChartLoadingLabel } from "../chart-loading/chart-loading-label";
import {
  DEFAULT_ANIMATION_EASING,
  DEFAULT_CHART_ENTER_TRANSITION,
} from "../chart-utils/animation";
import { partitionChartChildren } from "../chart-utils/chart-children";
import { toChartData, toDate } from "../chart-utils/chart-data";
import { shortDateFmt } from "../chart-utils/formatters";
import { ParentSize } from "../chart-utils/parent-size";
import {
  computeSeriesBarRevealClipPadding,
  computeSeriesBarWidth,
} from "../series-bar-layout/series-bar-layout";
import {
  decimateTimeSeries,
  filterDataByXDomain,
  maxRenderPointsForWidth,
} from "../time-series-data/time-series-data";
import { ChartRevealClip } from "./chart-reveal-clip";
import {
  bandKeysByAxis,
  extractBandConfigs,
  extractProjectionLineConfigs,
  mergeProjectionXDomainMax,
  mergeProjectionYDomain,
} from "./child-configs";
import {
  generateChartSkeletonData,
  generateChartSkeletonFromTarget,
} from "./skeleton-data";
import { useAnimatedYDomains } from "./use-animated-y-domains";
import { useChartPhaseOrchestrator } from "./use-chart-phase-orchestrator";

const SERIES_CLIP_EDGE_BLEED = 24;

export interface TimeSeriesChartInnerProps {
  animationDuration: number;
  animationEasing?: string;
  /** Loading vs ready — drives chart phase until transition orchestration lands. */
  chartStatus?: ChartStatus;
  children: ReactNode;
  /**
   * Base SVG clipPath id for grow animation. Uniquified per chart instance so
   * multiple charts on one page do not share a clipPath (#226).
   */
  clipPathId: string;
  /** Optional ComposedChart bar layout (forwarded into context). */
  composedBarDataKeys?: string[];
  composedBarGap?: number;
  composedBarSize?: number;
  composedMaxBarSize?: number;
  composedStacked?: boolean;
  composedStackGap?: number;
  composedStackOffsets?: Map<number, Map<string, number>>;
  containerRef: React.RefObject<HTMLDivElement | null>;
  data: ChartDatum[];
  enterTransition?: Transition;
  height: number;
  /** Series keys driving y-domain and tooltip (Line / Area / SeriesBar configs). */
  lines: LineConfig[];
  loadingLabel?: string;
  margin: Margin;
  onPhaseChange?: (phase: ChartPhase) => void;
  /** Signature of motion URL state — triggers reveal replay when it changes. */
  revealSignature?: string;
  /** Tween y-domain when the visible x-range changes during the ready phase. */
  tweenYDomainOnXDomainChange?: boolean;
  width: number;
  xDataKey: string;
  /** Visible x-domain for brush zoom. When set, y-domain and series use data in this range. */
  xDomain?: [Date, Date];
  /** Full dataset length for x-scale padding when `xDomain` is set. */
  xDomainSlotCount?: number;
  /** Animate y-domain on status / data transitions. @default true */
  yDomainTween?: boolean;
  yDomainTweenDuration?: number;
  /** When set, drives the y-axis max instead of scanning `lines` (e.g. stacked bar totals). */
  yScaleDomainMax?: number;
}

export function TimeSeriesChartInner(props: TimeSeriesChartInnerProps) {
  const { width, height } = props;

  if (width < 10 || height < 10) {
    return null;
  }

  return <TimeSeriesChartCore {...props} />;
}

function SeriesRevealClip({
  animationDuration,
  chartPhase,
  concealEpoch,
  enterTransition,
  onConcealComplete,
  revealEpoch,
  ...clipProps
}: Pick<
  React.ComponentProps<typeof ChartRevealClip>,
  "clipPathId" | "height" | "padding" | "paddingY" | "targetWidth"
> & {
  animationDuration: number;
  chartPhase: ChartPhase;
  concealEpoch: number;
  enterTransition?: Transition;
  onConcealComplete: () => void;
  revealEpoch: number;
}) {
  const isConcealing = chartPhase === "exitingReady" && animationDuration > 0;

  return (
    <ChartRevealClip
      {...clipProps}
      animating={chartPhase === "revealing" || isConcealing}
      enterTransition={
        enterTransition ?? {
          ...DEFAULT_CHART_ENTER_TRANSITION,
          duration: animationDuration / 1000,
        }
      }
      mode={isConcealing ? "conceal" : "reveal"}
      onComplete={isConcealing ? onConcealComplete : undefined}
      revealEpoch={isConcealing ? concealEpoch : revealEpoch}
    />
  );
}

const TimeSeriesChartCore = memo(
  ({
    width,
    height,
    data,
    xDataKey,
    margin,
    animationDuration,
    animationEasing = DEFAULT_ANIMATION_EASING,
    enterTransition,
    revealSignature,
    children,
    containerRef,
    lines,
    clipPathId,
    composedBarDataKeys,
    composedBarSize,
    composedMaxBarSize,
    composedBarGap,
    composedStacked,
    composedStackOffsets,
    composedStackGap,
    yScaleDomainMax,
    chartStatus = DEFAULT_CHART_STATUS,
    loadingLabel,
    yDomainTween = true,
    yDomainTweenDuration = DEFAULT_Y_DOMAIN_TWEEN_MS,
    xDomain,
    xDomainSlotCount,
    tweenYDomainOnXDomainChange = false,
    onPhaseChange,
  }: TimeSeriesChartInnerProps) => {
    const uniqueClipPathId = `${clipPathId}-${useId().replaceAll(":", "")}`;
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const resolveYDomain = useCallback(
      (sourceData: ChartDatum[], dataKeys: string[]) => {
        const axisGroups = groupLinesByYAxisId(lines);

        const usesDefaultOnly =
          axisGroups.size === 1 && axisGroups.has(DEFAULT_Y_AXIS_ID);

        const domainMax =
          usesDefaultOnly && yScaleDomainMax !== undefined
            ? yScaleDomainMax
            : undefined;

        return resolveTimeSeriesYDomain(sourceData, dataKeys, domainMax);
      },
      [lines, yScaleDomainMax]
    );

    const skeletonData = useMemo(() => {
      const primaryKey = lines[0]?.dataKey ?? "value";

      if (data.length === 0) {
        return generateChartSkeletonData({ dataKey: primaryKey });
      }

      return generateChartSkeletonFromTarget(data, primaryKey);
    }, [data, lines]);

    const {
      chartPhase,
      plotData,
      revealEpoch,
      concealEpoch,
      isLoaded,
      notifyLoadingPulseComplete,
      notifyRevealConcealComplete,
      notifyYDomainTweenComplete,
    } = useChartPhaseOrchestrator({
      animationDuration,
      chartStatus,
      revealSignature,
      skeletonData,
      targetData: data,
      yDomainTweenDuration,
    });

    useEffect(() => {
      onPhaseChange?.(chartPhase);
    }, [chartPhase, onPhaseChange]);

    const xAccessor = useCallback(
      (d: ChartDatum) => toDate(d[xDataKey]),
      [xDataKey]
    );

    const visiblePlotData = useMemo(() => {
      if (!xDomain) {
        return plotData;
      }

      return filterDataByXDomain(plotData, xDomain, xAccessor);
    }, [plotData, xDomain, xAccessor]);

    const projectionConfigs = useMemo(
      () => extractProjectionLineConfigs(children),
      [children]
    );

    const nextBandConfigs = extractBandConfigs(children);
    const [bandConfigs, setBandConfigs] = useState(nextBandConfigs);

    if (JSON.stringify(nextBandConfigs) !== JSON.stringify(bandConfigs)) {
      setBandConfigs(nextBandConfigs);
    }

    const bandKeysByAxisId = useMemo(
      () => bandKeysByAxis(bandConfigs),
      [bandConfigs]
    );

    const xScale = useMemo(() => {
      const minTime = xDomain
        ? xDomain[0].getTime()
        : (extent(plotData, (d) => xAccessor(d).getTime())[0] ?? 0);

      let maxTime = xDomain
        ? xDomain[1].getTime()
        : (extent(plotData, (d) => xAccessor(d).getTime())[1] ?? minTime);

      if (!xDomain) {
        maxTime = mergeProjectionXDomainMax(maxTime, projectionConfigs);
      }

      return scaleTime().domain([minTime, maxTime]).range([0, innerWidth]);
    }, [innerWidth, plotData, projectionConfigs, xAccessor, xDomain]);

    const seriesSourceData = xDomain ? plotData : visiblePlotData;

    const renderData = useMemo(() => {
      const valueKeys = lines.map((line) => line.dataKey);

      for (const keys of Object.values(bandKeysByAxisId)) {
        for (const key of keys) {
          if (!valueKeys.includes(key)) {
            valueKeys.push(key);
          }
        }
      }

      return decimateTimeSeries(
        seriesSourceData,
        maxRenderPointsForWidth(innerWidth),
        valueKeys
      );
    }, [seriesSourceData, innerWidth, lines, bandKeysByAxisId]);

    const columnWidth = useMemo(() => {
      const slotCount =
        xDomain && xDomainSlotCount !== undefined
          ? xDomainSlotCount
          : visiblePlotData.length;

      if (slotCount < 2) {
        return 0;
      }

      return innerWidth / (slotCount - 1);
    }, [innerWidth, visiblePlotData.length, xDomain, xDomainSlotCount]);

    const yDomainSkeletonByAxis = useMemo(
      () =>
        computeYDomainsByAxis({
          lines,
          resolveDomain: (dataKeys) => resolveYDomain(skeletonData, dataKeys),
        }),
      [lines, resolveYDomain, skeletonData]
    );

    const yDomainTargetByAxis = useMemo(() => {
      const base = computeYDomainsByAxis({
        extraKeysByAxis: bandKeysByAxisId,
        lines,
        resolveDomain: (dataKeys) =>
          resolveYDomain(xDomain ? visiblePlotData : data, dataKeys),
      });

      if (projectionConfigs.length === 0) {
        return base;
      }

      const merged = Object.fromEntries(
        Object.entries(base).map(([axisId, domain]) => [
          axisId,
          mergeProjectionYDomain(domain, projectionConfigs, axisId),
        ])
      );

      for (const config of projectionConfigs) {
        merged[config.yAxisId] ??= mergeProjectionYDomain(
          [0, 100],
          projectionConfigs,
          config.yAxisId
        );
      }

      return merged;
    }, [
      bandKeysByAxisId,
      data,
      lines,
      projectionConfigs,
      resolveYDomain,
      visiblePlotData,
      xDomain,
    ]);

    const animatedYDomainsByAxis = useAnimatedYDomains({
      chartPhase,
      durationMs: yDomainTweenDuration,
      enabled: yDomainTween,
      onSettled: notifyYDomainTweenComplete,
      skeletonByAxis: yDomainSkeletonByAxis,
      targetByAxis: yDomainTargetByAxis,
      tweenOnTargetChange:
        yDomainTween || (tweenYDomainOnXDomainChange && xDomain !== undefined),
    });

    const yDomainsForScales = animatedYDomainsByAxis;

    const yScales = useMemo(
      () =>
        buildYScalesFromDomains({
          domainsByAxis: yDomainsForScales,
          innerHeight,
          lines,
        }),
      [yDomainsForScales, innerHeight, lines]
    );

    const yScale = getPrimaryYScale(
      yScales,
      scaleLinear().domain([0, 100]).nice().range([innerHeight, 0])
    );

    const dateLabels = useMemo(
      () => visiblePlotData.map((d) => shortDateFmt.format(xAccessor(d))),
      [visiblePlotData, xAccessor]
    );

    const canInteract = isLoaded && isChartInteractionPhase(chartPhase);

    const {
      tooltipData,
      setTooltipData,
      selection,
      clearSelection,
      interactionHandlers,
      interactionClassName,
    } = useChartInteraction({
      bands: bandConfigs,
      canInteract,
      data: visiblePlotData,
      lines,
      margin,
      xAccessor,
      xScale,
      yScale,
      yScales,
    });

    const layers = useMemo(() => partitionChartChildren(children), [children]);

    const [registeredReferenceAreas, setRegisteredReferenceAreas] = useState(
      () => new Map<string, ReferenceAreaConfig>()
    );

    const registerReferenceArea = useCallback(
      (id: string, config: ReferenceAreaConfig) => {
        setRegisteredReferenceAreas((prev) => {
          const existing = prev.get(id);

          if (
            existing &&
            existing.yAxisId === config.yAxisId &&
            existing.y1 === config.y1 &&
            existing.y2 === config.y2 &&
            existing.axisLabelColor === config.axisLabelColor
          ) {
            return prev;
          }

          const next = new Map(prev);
          next.set(id, config);

          return next;
        });
      },
      []
    );

    const unregisterReferenceArea = useCallback((id: string) => {
      setRegisteredReferenceAreas((prev) => {
        if (!prev.has(id)) {
          return prev;
        }

        const next = new Map(prev);
        next.delete(id);

        return next;
      });
    }, []);

    const referenceAreaRegistration = useMemo(
      () => ({ registerReferenceArea, unregisterReferenceArea }),
      [registerReferenceArea, unregisterReferenceArea]
    );

    const referenceAreas = useMemo(() => {
      const extracted = extractReferenceAreaConfigs(children);
      const registered = [...registeredReferenceAreas.values()];

      if (registered.length === 0) {
        return extracted;
      }

      if (extracted.length === 0) {
        return registered;
      }

      return [...extracted, ...registered];
    }, [children, registeredReferenceAreas]);

    const contextValue = {
      animationDuration,
      animationEasing,
      bands: bandConfigs,
      chartPhase,
      chartStatus,
      clearSelection,
      columnWidth,
      composedBarDataKeys,
      composedBarGap,
      composedBarSize,
      composedMaxBarSize,
      composedStacked,
      composedStackGap,
      composedStackOffsets,
      containerRef,
      data: visiblePlotData,
      dateLabels,
      enterTransition,
      height,
      innerHeight,
      innerWidth,
      isLoaded,
      lines,
      loadingLabel,
      margin,
      notifyLoadingPulseComplete,
      referenceAreas,
      renderData,
      revealEpoch,
      selection,
      setTooltipData,
      tooltipData,
      width,
      xAccessor,
      xDomain,
      xDomainSlotCount,
      xScale,
      yDomainSkeletonByAxis,
      yDomainTargetByAxis,
      yDomainTweenDuration,
      yScale,
      yScales,
    };

    const useClipReveal =
      renderData.length > 1 && innerWidth > 0 && animationDuration > 0;

    const barRevealClipPadding = useMemo(() => {
      if (
        composedBarDataKeys === undefined ||
        composedBarDataKeys.length === 0
      ) {
        return 0;
      }

      const barWidth = computeSeriesBarWidth({
        columnWidth,
        composedBarGap,
        composedBarSize,
        composedMaxBarSize,
        dataLength: plotData.length,
        innerWidth,
        seriesCount: composedBarDataKeys.length,
        stacked: composedStacked,
      });

      return computeSeriesBarRevealClipPadding({
        barWidth,
        gap: composedBarGap,
        seriesCount: composedBarDataKeys.length,
        stacked: composedStacked,
      });
    }, [
      columnWidth,
      composedBarDataKeys,
      composedBarGap,
      composedBarSize,
      composedMaxBarSize,
      composedStacked,
      innerWidth,
      plotData.length,
    ]);

    const revealClipPadding = xDomain
      ? barRevealClipPadding
      : Math.max(barRevealClipPadding, SERIES_CLIP_EDGE_BLEED);

    const revealClipPaddingY = Math.max(
      barRevealClipPadding,
      SERIES_CLIP_EDGE_BLEED
    );

    return (
      <ReferenceAreaRegistrationContext.Provider
        value={referenceAreaRegistration}
      >
        <ChartProvider value={contextValue}>
          <svg
            aria-hidden="true"
            className="overflow-visible"
            height={height}
            width={width}
          >
            <defs>
              {layers.defs}
              {useClipReveal ? (
                <SeriesRevealClip
                  animationDuration={animationDuration}
                  chartPhase={chartPhase}
                  clipPathId={uniqueClipPathId}
                  concealEpoch={concealEpoch}
                  enterTransition={enterTransition}
                  height={innerHeight}
                  onConcealComplete={notifyRevealConcealComplete}
                  padding={revealClipPadding}
                  paddingY={revealClipPaddingY}
                  revealEpoch={revealEpoch}
                  targetWidth={innerWidth}
                />
              ) : null}
            </defs>

            <rect
              fill="transparent"
              height={height}
              width={width}
              x={0}
              y={0}
            />

            <g
              {...interactionHandlers}
              className={interactionClassName}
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
              {useClipReveal ? (
                <g clipPath={`url(#${uniqueClipPathId})`}>{layers.series}</g>
              ) : (
                layers.series
              )}
              {layers.postOverlay}
            </g>
          </svg>
        </ChartProvider>
      </ReferenceAreaRegistrationContext.Provider>
    );
  }
);

TimeSeriesChartCore.displayName = "TimeSeriesChartCore";

export interface TimeSeriesChartProps {
  /** Animation duration in milliseconds. @default 1100 */
  animationDuration?: number;
  /** CSS easing for clip-reveal. @default cubic-bezier(0.85, 0, 0.15, 1) */
  animationEasing?: string;
  /** Aspect ratio as "width / height". Omit to fill a sized parent. @default "2 / 1" */
  aspectRatio?: string;
  /** Child components (series, Grid, axes, ChartTooltip, etc.) */
  children: ReactNode;
  /** Additional class name for the container */
  className?: string;
  /** Data array - each item should have a date field and numeric values */
  data: readonly object[];
  /** Motion enter transition (spring or cubic-bezier tween). */
  enterTransition?: Transition;
  /** Centered shimmer label while loading. */
  loadingLabel?: string;
  /** Chart margins @default { top: 40, right: 40, bottom: 40, left: 40 } */
  margin?: Partial<Margin>;
  /** Fires when the internal chart phase changes (e.g. OG capture readiness). */
  onPhaseChange?: (phase: ChartPhase) => void;
  revealSignature?: string;
  /** Loading vs ready — drives chart phase and loading chrome. @default "ready" */
  status?: ChartStatus;
  /** Inline container styles (e.g. fixed height for brush strip). */
  style?: CSSProperties;
  /** Tween y-domain when brush changes the visible x-range. @default false */
  tweenYDomainOnXDomainChange?: boolean;
  /** Key in data for the x-axis (date). @default "date" */
  xDataKey?: string;
  /** Visible x-domain for brush zoom. */
  xDomain?: [Date, Date];
  /** Full dataset length for x-scale padding when `xDomain` is set. */
  xDomainSlotCount?: number;
  /** Animate y-domain when status or target domain changes. @default true */
  yDomainTween?: boolean;
  /** Animate y-domain over this duration (ms) on status transitions. @default 500 */
  yDomainTweenDuration?: number;
}

/** Series and layout a chart root derives from its children. */
type TimeSeriesChartSeriesProps = Pick<
  TimeSeriesChartInnerProps,
  | "clipPathId"
  | "composedBarDataKeys"
  | "composedBarGap"
  | "composedBarSize"
  | "composedMaxBarSize"
  | "composedStacked"
  | "composedStackGap"
  | "composedStackOffsets"
  | "lines"
  | "yScaleDomainMax"
>;

const DEFAULT_MARGIN: Margin = { bottom: 40, left: 40, right: 40, top: 40 };

const LOADING_LABEL_PHASES = new Set<ChartPhase>([
  "loading",
  "exiting",
  "gridTweenReady",
  "revealingLoading",
]);

/**
 * Root shared by `LineChart`, `AreaChart` and `ComposedChart`: a container
 * that measures itself, the time-series core and the loading label. Each
 * chart passes the series it extracted from its children.
 */
export function TimeSeriesChart({
  animationDuration = 1100,
  aspectRatio = "2 / 1",
  children,
  className = "",
  data,
  loadingLabel,
  margin: marginProp,
  onPhaseChange,
  status = DEFAULT_CHART_STATUS,
  style,
  xDataKey = "date",
  ...coreProps
}: TimeSeriesChartProps & TimeSeriesChartSeriesProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const margin = { ...DEFAULT_MARGIN, ...marginProp };

  const [chartPhase, setChartPhase] = useState<ChartPhase>(() =>
    resolveRestingChartPhase(status)
  );

  const handlePhaseChange = useCallback(
    (phase: ChartPhase) => {
      setChartPhase(phase);
      onPhaseChange?.(phase);
    },
    [onPhaseChange]
  );

  const showLoadingLabel =
    (loadingLabel?.trim() ?? "") !== "" && LOADING_LABEL_PHASES.has(chartPhase);

  const aspectRatioStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-aspect-ratio": aspectRatio,
    ...style,
  };

  return (
    <div
      className={cn(
        "relative aspect-(--chart-aspect-ratio) w-full touch-none",
        className
      )}
      ref={containerRef}
      style={aspectRatioStyle}
    >
      <ParentSize debounceTime={10}>
        {({ width, height }) => (
          <TimeSeriesChartInner
            {...coreProps}
            animationDuration={animationDuration}
            chartStatus={status}
            containerRef={containerRef}
            data={toChartData(data)}
            height={height}
            loadingLabel={loadingLabel}
            margin={margin}
            onPhaseChange={handlePhaseChange}
            width={width}
            xDataKey={xDataKey}
          >
            {children}
          </TimeSeriesChartInner>
        )}
      </ParentSize>
      {showLoadingLabel ? (
        <ChartLoadingLabel
          exiting={chartPhase !== "loading"}
          text={loadingLabel}
        />
      ) : null}
    </div>
  );
}

"use client";

import type { Transition } from "motion/react";
import type { ReactElement, ReactNode } from "react";
import type { ArcDatum, SunburstNode } from "./sunburst";
import type { SunburstContextValue } from "./sunburst-context";

import {
  isValidElement,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { cn } from "cn";
import { animate, motion } from "motion/react";

import {
  getChartChildName,
  isChartDefComponent,
  toChildList,
  withIndexKey,
} from "../chart-utils/chart-children";
import {
  buildArcs,
  buildHoverGrowTargets,
  buildSunburstEnterTiming,
  defaultSunburstGrowPadding,
  maxHoverSegmentThickness,
} from "./sunburst";
import {
  defaultSunburstColors,
  opacityForRelativeDepth,
  SunburstProvider,
} from "./sunburst-context";

const DEFAULT_HOVER_POP = 8;

function isOutsideSvgComponent(name: string) {
  return name === "SunburstBreadcrumb" || name === "SunburstHint";
}

function isSunburstSegment(
  child: ReactNode
): child is ReactElement<{ index: number }> {
  return (
    isValidElement(child) && getChartChildName(child) === "SunburstSegment"
  );
}

function sortSunburstSegments(
  segments: ReactElement<{ index: number }>[],
  arcs: ArcDatum[]
) {
  return [...segments].toSorted((a, b) => {
    const arcA = arcs[a.props.index];
    const arcB = arcs[b.props.index];
    const depthA = arcA?.depth ?? 0;
    const depthB = arcB?.depth ?? 0;

    if (depthA !== depthB) {
      return depthB - depthA;
    }

    return (b.props.index ?? 0) - (a.props.index ?? 0);
  });
}

export interface SunburstChartProps {
  /** Segments, labels, and center content */
  children: ReactNode;
  /** Wrapper class */
  className?: string;
  /** Hierarchical data tree */
  data: SunburstNode;
  /** Scale ring-by-ring stagger timing @default 1 */
  enterStaggerScale?: number;
  /** Override the enter animation transition */
  enterTransition?: Transition;
  /** Controlled focus node id for drill-down. */
  focusId?: string;
  /** Controlled hover — arc index in the arcs array. */
  hoveredIndex?: number | null;
  /**
   * Segment grow distance on hover (px), cumulative along the path from root to hovered node
   * @default 8
   */
  hoverPop?: number;
  /** Called when focus changes via segment click or breadcrumb. */
  onFocusChange?: (focusId: string) => void;
  /** Hover state callback */
  onHoverChange?: (index: number | null) => void;
  /** Inset reserved for hover growth; defaults from layout depth and hoverPop. */
  padding?: number;
  /** Bump to replay the initialization animation. @default 0 */
  playKey?: number;
  /** Chart diameter in pixels @default 520 */
  size?: number;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onStoreChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onStoreChange);

  return () => {
    query.removeEventListener("change", onStoreChange);
  };
}

function getReducedMotionSnapshot() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.(REDUCED_MOTION_QUERY).matches
  );
}

function getReducedMotionServerSnapshot() {
  return false;
}

const SunburstChartCore = memo(
  ({
    data,
    size = 520,
    playKey = 0,
    className,
    focusId: focusIdProp,
    onFocusChange,
    hoveredIndex: hoveredIndexProp,
    onHoverChange,
    hoverPop = DEFAULT_HOVER_POP,
    padding: paddingProp,
    enterTransition,
    enterStaggerScale = 1,
    children,
  }: SunburstChartProps) => {
    const fullRadius = size / 2;
    const containerRef = useRef<HTMLDivElement>(null);

    const { arcs, maxDepth, focusById, rootId } = useMemo(
      () => buildArcs(data),
      [data]
    );

    const growPadding = useMemo(
      () => paddingProp ?? defaultSunburstGrowPadding(maxDepth, size, hoverPop),
      [paddingProp, maxDepth, size, hoverPop]
    );

    const radius = Math.max(8, fullRadius - growPadding);

    const prefersReducedMotion = useSyncExternalStore(
      subscribeReducedMotion,
      getReducedMotionSnapshot,
      getReducedMotionServerSnapshot
    );

    const skipEnterAnimation = prefersReducedMotion;

    const [internalHoveredArc, setInternalHoveredArc] =
      useState<ArcDatum | null>(null);

    const [internalHoveredIndex, setInternalHoveredIndex] = useState<
      number | null
    >(null);

    const growRef = useRef<Map<string, number>>(new Map());
    const [grow, setGrow] = useState<Map<string, number>>(() => new Map());

    const [internalFocusId, setInternalFocusId] = useState(rootId);
    const [prevFocusId, setPrevFocusId] = useState(rootId);
    const [zoomT, setZoomT] = useState(1);

    const isFocusControlled = focusIdProp !== undefined;
    const focusId = isFocusControlled ? focusIdProp : internalFocusId;

    const isHoverControlled = hoveredIndexProp !== undefined;

    const hoveredArcIndex = isHoverControlled
      ? hoveredIndexProp
      : internalHoveredIndex;

    const hoveredArc = useMemo(() => {
      if (hoveredArcIndex !== null) {
        return arcs[hoveredArcIndex] ?? null;
      }

      return internalHoveredArc;
    }, [arcs, hoveredArcIndex, internalHoveredArc]);

    const setHoveredArcIndex = useCallback(
      (index: number | null) => {
        if (isHoverControlled) {
          onHoverChange?.(index);
        } else {
          setInternalHoveredIndex(index);
          setInternalHoveredArc(index === null ? null : (arcs[index] ?? null));
        }
      },
      [arcs, isHoverControlled, onHoverChange]
    );

    const setHoveredArc = useCallback(
      (arc: ArcDatum | null) => {
        setHoveredArcIndex(arc ? arc.arcIndex : null);
      },
      [setHoveredArcIndex]
    );

    const setFocusId = useCallback(
      (nextId: string) => {
        if (isFocusControlled) {
          onFocusChange?.(nextId);
        } else {
          setInternalFocusId(nextId);
        }
      },
      [isFocusControlled, onFocusChange]
    );

    const rootFocus = focusById.get(rootId);
    const focus = focusById.get(focusId) ?? rootFocus;
    const prevFocus = focusById.get(prevFocusId) ?? focus;

    const [focusResetKey, setFocusResetKey] = useState({
      isFocusControlled,
      rootId,
    });

    if (
      focusResetKey.rootId !== rootId ||
      focusResetKey.isFocusControlled !== isFocusControlled
    ) {
      setFocusResetKey({ isFocusControlled, rootId });

      if (!isFocusControlled) {
        setInternalFocusId(rootId);
      }

      setPrevFocusId(rootId);
      setZoomT(1);
    }

    const enterTiming = useMemo(
      () => buildSunburstEnterTiming(arcs, enterStaggerScale),
      [arcs, enterStaggerScale]
    );

    const growControls = useRef<ReturnType<typeof animate> | null>(null);
    const zoomControls = useRef<ReturnType<typeof animate> | null>(null);
    const zoomGen = useRef(0);

    const zoomTo = useCallback(
      (nextId: string) => {
        if (nextId === focusId) {
          return;
        }

        setHoveredArc(null);
        growControls.current?.stop();
        growRef.current = new Map();
        setGrow(growRef.current);
        setPrevFocusId(focusId);
        setFocusId(nextId);
        zoomControls.current?.stop();
        zoomGen.current += 1;
        const gen = zoomGen.current;

        if (getReducedMotionSnapshot()) {
          setZoomT(1);

          return;
        }

        setZoomT(0);
        zoomControls.current = animate(0, 1, {
          duration: 0.75,
          ease: [0.22, 1, 0.36, 1],
          onComplete: () => {
            if (zoomGen.current === gen) {
              setZoomT(1);
              setPrevFocusId(nextId);
            }
          },
          onUpdate: (value) => {
            if (zoomGen.current === gen) {
              setZoomT(value);
            }
          },
        });
      },
      [focusId, setFocusId, setHoveredArc]
    );

    const isDescendant = useCallback(
      (d: ArcDatum, ancestorId: string) =>
        d.id === ancestorId || d.id.startsWith(`${ancestorId} / `),
      []
    );

    const isOnHoverPath = useCallback(
      (d: ArcDatum, hoveredId: string) =>
        d.id === hoveredId || hoveredId.startsWith(`${d.id} / `),
      []
    );

    const isRelated = useCallback(
      (d: ArcDatum) => {
        if (!hoveredArc) {
          return true;
        }

        return (
          isDescendant(d, hoveredArc.id) ||
          hoveredArc.id.startsWith(`${d.id} / `)
        );
      },
      [hoveredArc, isDescendant]
    );

    const growTargets = useMemo(
      () =>
        hoveredArc && focus
          ? buildHoverGrowTargets(
              arcs,
              hoveredArc,
              focus,
              maxDepth,
              radius,
              hoverPop,
              isOnHoverPath
            )
          : new Map<string, number>(),
      [hoveredArc, arcs, hoverPop, isOnHoverPath, focus, maxDepth, radius]
    );

    useEffect(() => {
      const targets = growTargets;
      const starts = new Map(growRef.current);
      const ids = new Set<string>([...starts.keys(), ...targets.keys()]);

      growControls.current?.stop();

      if (prefersReducedMotion) {
        growRef.current = targets;
      } else {
        growControls.current = animate(0, 1, {
          duration: 0.42,
          ease: [0.22, 1, 0.36, 1],
          onUpdate: (p) => {
            const next = new Map<string, number>();

            for (const id of ids) {
              const start = starts.get(id) ?? 0;
              const target = targets.get(id) ?? 0;
              const val = start + (target - start) * p;

              if (val > 0.01) {
                next.set(id, val);
              }
            }

            growRef.current = next;
            setGrow(next);
          },
        });
      }

      return () => growControls.current?.stop();
    }, [growTargets, prefersReducedMotion]);

    const displayedGrow = prefersReducedMotion ? growTargets : grow;

    const getColor = useCallback(
      (categoryIndex: number, nodeColor?: string) => {
        if (nodeColor !== undefined && nodeColor !== "") {
          return nodeColor;
        }

        return (
          defaultSunburstColors[categoryIndex % defaultSunburstColors.length] ??
          defaultSunburstColors[0]
        );
      },
      []
    );

    const getFill = useCallback(
      (arcIndex: number, fillOverride?: string, colorOverride?: string) => {
        if (fillOverride !== undefined && fillOverride !== "") {
          return fillOverride;
        }

        const arc = arcs[arcIndex];

        if (!arc) {
          return defaultSunburstColors[0];
        }

        return (
          colorOverride ?? arc.fill ?? arc.color ?? getColor(arc.categoryIndex)
        );
      },
      [arcs, getColor]
    );

    const getFillOpacity = useCallback(
      (relativeDepth: number, override?: number) =>
        override ?? opacityForRelativeDepth(relativeDepth),
      []
    );

    const growAmountForArc = useCallback(
      (arcId: string) => displayedGrow.get(arcId) ?? 0,
      [displayedGrow]
    );

    const maxExpandedThickness = useMemo(
      () => maxHoverSegmentThickness(maxDepth, radius, hoverPop),
      [maxDepth, radius, hoverPop]
    );

    if (!(focus && prevFocus)) {
      return null;
    }

    const defsChildren: ReactNode[] = [];
    const outsideChildren: ReactNode[] = [];
    const svgChildren: ReactNode[] = [];

    for (const [index, node] of toChildList(children).entries()) {
      if (!isValidElement<object>(node)) {
        svgChildren.push(node);
        continue;
      }

      const child = withIndexKey(node, index);

      if (isChartDefComponent(child)) {
        defsChildren.push(child);
      } else if (isOutsideSvgComponent(getChartChildName(child))) {
        outsideChildren.push(child);
      } else {
        svgChildren.push(child);
      }
    }

    const segmentChildren = svgChildren.filter(isSunburstSegment);

    const otherSvgChildren = svgChildren.filter(
      (child) => !isSunburstSegment(child)
    );

    const orderedSegments = sortSunburstSegments(segmentChildren, arcs);
    const orderedSvgChildren = [...orderedSegments, ...otherSvgChildren];

    const providerValue: SunburstContextValue = {
      arcs,
      containerRef,
      data,
      enterStaggerScale,
      enterTiming,
      enterTransition,
      focus,
      focusById,
      focusId,
      getColor,
      getFill,
      getFillOpacity,
      growAmountForArc,
      hoveredArc,
      hoveredArcIndex,
      hoverPop,
      isDescendant,
      isRelated,
      maxDepth,
      maxExpandedThickness,
      playKey,
      prevFocus,
      radius,
      rootId,
      setHoveredArc,
      setHoveredArcIndex,
      size,
      skipEnterAnimation,
      zoomT,
      zoomTo,
    };

    const sizeStyle: React.CSSProperties &
      Record<`--${string}`, string | number> = { "--chart-width": `${size}px` };

    const sizeStyle2: React.CSSProperties &
      Record<`--${string}`, string | number> = {
      "--chart-max-width": `${size}px`,
    };

    return (
      <SunburstProvider value={providerValue}>
        <div
          className={cn("w-(--chart-width) max-w-full", className)}
          ref={containerRef}
          style={sizeStyle}
        >
          {outsideChildren.filter(
            (child) =>
              isValidElement(child) &&
              getChartChildName(child) === "SunburstBreadcrumb"
          )}
          <div
            className="mx-auto aspect-square w-full max-w-(--chart-max-width)"
            style={sizeStyle2}
          >
            <motion.svg
              animate={{ opacity: 1 }}
              aria-label={`Sunburst chart of ${data.name}`}
              initial={{ opacity: 0 }}
              onPointerLeave={() => {
                setHoveredArc(null);
              }}
              // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an img element can't hold the interactive segments
              role="img"
              className="block overflow-visible"
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              viewBox={`${-fullRadius} ${-fullRadius} ${size} ${size}`}
              width="100%"
            >
              {defsChildren.length > 0 ? <defs>{defsChildren}</defs> : null}
              {orderedSvgChildren}
            </motion.svg>
          </div>
          {outsideChildren.filter(
            (child) =>
              isValidElement(child) &&
              getChartChildName(child) === "SunburstHint"
          )}
        </div>
      </SunburstProvider>
    );
  }
);

SunburstChartCore.displayName = "SunburstChartCore";

export function SunburstChart(props: SunburstChartProps) {
  return <SunburstChartCore {...props} />;
}

SunburstChart.displayName = "SunburstChart";

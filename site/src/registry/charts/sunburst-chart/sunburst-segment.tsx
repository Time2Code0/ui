"use client";

import { memo, useMemo } from "react";

import { cn } from "cn";
import { motion, useTransform } from "motion/react";

import { useEnterComplete } from "../chart-utils/use-enter-complete";
import { useMountProgress } from "../chart-utils/use-mount-progress";
import { applyHoverGrow, arcPath, transitionGeometry } from "./sunburst";
import {
  sunburstCssVars,
  useSunburstHover,
  useSunburstStable,
} from "./sunburst-context";

const HOVER_DIM_TRANSITION = { duration: 0.16, ease: "easeOut" as const };

export interface SunburstSegmentProps {
  /** Optional color override */
  color?: string;
  /** Optional fill override (patterns/gradients) */
  fill?: string;
  /** Optional fill opacity override */
  fillOpacity?: number;
  /** Arc index from `buildArcs(data).arcs` */
  index: number;
}

export const SunburstSegment = memo(
  ({
    index,
    color: colorProp,
    fill: fillProp,
    fillOpacity: fillOpacityProp,
  }: SunburstSegmentProps) => {
    const {
      arcs,
      focus,
      prevFocus,
      maxDepth,
      radius,
      zoomT,
      enterTiming,
      enterTransition,
      playKey,
      skipEnterAnimation,
      growAmountForArc,
      getFill,
      getFillOpacity,
      isRelated,
      maxExpandedThickness,
      zoomTo,
    } = useSunburstStable();

    const { setHoveredArc, setHoveredArcIndex } = useSunburstHover();

    const arc = arcs[index];

    const segmentDelay =
      (arc ? enterTiming.segmentDelays.get(arc.id)?.delay : undefined) ?? 0;

    const replayId = arc?.id ?? `missing-${index}`;

    const base = useMemo(() => {
      if (!arc) {
        return null;
      }

      return transitionGeometry(arc, prevFocus, focus, maxDepth, radius, zoomT);
    }, [arc, prevFocus, focus, maxDepth, radius, zoomT]);

    const visualGeometry = useMemo(() => {
      if (!(arc && base)) {
        return null;
      }

      return applyHoverGrow(
        base,
        arc.id,
        growAmountForArc,
        maxExpandedThickness
      );
    }, [arc, base, growAmountForArc, maxExpandedThickness]);

    const enterProgress = useMountProgress(
      enterTransition,
      segmentDelay,
      `${playKey}-enter-${replayId}`
    );

    const enterComplete = useEnterComplete(enterProgress);
    const enterScale = useTransform(enterProgress, [0, 1], [0, 1]);

    const animatedHitPath = useTransform(enterProgress, (value) =>
      base ? (arcPath(base, value, 1) ?? "") : ""
    );

    const animatedVisualPath = useTransform(enterProgress, (value) =>
      visualGeometry ? (arcPath(visualGeometry, value, 1) ?? "") : ""
    );

    if (!arc) {
      return null;
    }

    if (!base) {
      return null;
    }

    const showStatic = skipEnterAnimation || enterComplete;

    const fullHitPath = arcPath(base, 1, 1);

    const fullVisualPath = visualGeometry
      ? arcPath(visualGeometry, 1, 1)
      : null;

    if (!(
      fullHitPath !== null &&
      fullHitPath !== "" &&
      fullVisualPath !== null &&
      fullVisualPath !== ""
    )) {
      return null;
    }

    const relativeDepth = arc.depth - focus.depth;
    const segmentFill = getFill(index, fillProp, colorProp);
    const fillOpacity = fillOpacityProp ?? getFillOpacity(relativeDepth);
    const related = isRelated(arc);
    const layerOpacity = related ? 1 : 0.25;

    const groupClassName = cn(
      "origin-[0px_0px]",
      arc.hasChildren ? "cursor-pointer" : "cursor-default"
    );

    const hitHandlers = {
      onClick: () => {
        if (arc.hasChildren) {
          zoomTo(arc.id);
        }
      },
      onPointerEnter: () => {
        setHoveredArc(arc);
        setHoveredArcIndex(index);
      },
    };

    const visualPathProps = {
      fill: segmentFill,
      fillOpacity,
      pointerEvents: "none" as const,
      stroke: sunburstCssVars.ring,
      strokeLinejoin: "round" as const,
      strokeWidth: 1,
    };

    if (showStatic) {
      return (
        <motion.g
          animate={{ opacity: layerOpacity }}
          className={groupClassName}
          initial={false}
          {...hitHandlers}
          transition={{ opacity: HOVER_DIM_TRANSITION }}
        >
          <path d={fullHitPath} fill="transparent" />
          <path d={fullVisualPath} {...visualPathProps} />
        </motion.g>
      );
    }

    return (
      <motion.g
        animate={{ opacity: layerOpacity }}
        className={groupClassName}
        initial={false}
        {...hitHandlers}
        style={{ scale: enterScale, transformOrigin: "0px 0px" }}
        transition={{ opacity: HOVER_DIM_TRANSITION }}
      >
        <motion.path d={animatedHitPath} fill="transparent" />
        <motion.path d={animatedVisualPath} {...visualPathProps} />
      </motion.g>
    );
  }
);

SunburstSegment.displayName = "SunburstSegment";

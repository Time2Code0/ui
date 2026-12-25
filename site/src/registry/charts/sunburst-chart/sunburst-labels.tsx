"use client";

import { memo } from "react";

import { motion, useTransform } from "motion/react";

import { DEFAULT_CHART_ENTER_TRANSITION } from "../chart-utils/animation";
import { isNumber } from "../chart-utils/type-guards";
import { useEnterComplete } from "../chart-utils/use-enter-complete";
import { useMountProgress } from "../chart-utils/use-mount-progress";
import {
  applyHoverGrow,
  geomCentroidAngle,
  geomCentroidRadius,
  transitionGeometry,
} from "./sunburst";
import { sunburstCssVars, useSunburstStable } from "./sunburst-context";

export interface SunburstLabelsProps {
  /** SVG group class */
  className?: string;
  /** Label fill color @default var(--color-foreground-muted) */
  fill?: string;
  /** Label font size @default 11 */
  fontSize?: number;
  /** Outline stroke for contrast @default var(--color-background) */
  stroke?: string;
  /** Outline width (`0` to disable) @default 2.5 */
  strokeWidth?: number;
}

export const SunburstLabels = memo(
  ({
    fontSize = 11,
    fill = sunburstCssVars.label,
    stroke = sunburstCssVars.background,
    strokeWidth = 2.5,
    className,
  }: SunburstLabelsProps) => {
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
      isRelated,
      maxExpandedThickness,
    } = useSunburstStable();

    const enterDuration = isNumber(enterTransition?.duration)
      ? enterTransition.duration
      : DEFAULT_CHART_ENTER_TRANSITION.duration;

    const labelsDelay = enterTiming.maxDelay + enterDuration * 0.85;

    const labelsProgress = useMountProgress(
      enterTransition,
      labelsDelay,
      `${playKey}-labels`
    );

    const labelsComplete = useEnterComplete(labelsProgress);
    const labelOpacity = useTransform(labelsProgress, [0, 1], [0, 1]);
    const showLabels = skipEnterAnimation || labelsComplete;

    return (
      <g className={className}>
        {arcs.map((arc) => {
          const base = transitionGeometry(
            arc,
            prevFocus,
            focus,
            maxDepth,
            radius,
            zoomT
          );

          if (!base) {
            return null;
          }

          const g = applyHoverGrow(
            base,
            arc.id,
            growAmountForArc,
            maxExpandedThickness
          );

          const angleSpan = g.a1 - g.a0;
          const r = geomCentroidRadius(g);

          if (angleSpan * r < 26 || g.outerR - g.innerR < 16) {
            return null;
          }

          if (!isRelated(arc)) {
            return null;
          }

          const mid = geomCentroidAngle(g);
          const x = Math.sin(mid) * r;
          const y = -Math.cos(mid) * r;
          let deg = (mid * 180) / Math.PI - 90;

          if (deg > 90) {
            deg -= 180;
          }

          if (deg < -90) {
            deg += 180;
          }

          const labelProps = {
            dominantBaseline: "middle",
            fill,
            fontSize,
            fontWeight: 600,
            pointerEvents: "none",
            textAnchor: "middle",
            transform: `rotate(${deg} ${x} ${y})`,
            x,
            y,
            ...(strokeWidth > 0
              ? ({
                  paintOrder: "stroke",
                  stroke,
                  strokeLinejoin: "round",
                  strokeWidth,
                } as const)
              : undefined),
          } as const;

          if (showLabels) {
            return (
              <text key={`label-${arc.id}`} {...labelProps}>
                {arc.name}
              </text>
            );
          }

          return (
            <motion.text
              key={`label-${arc.id}`}
              {...labelProps}
              style={{ opacity: labelOpacity }}
            >
              {arc.name}
            </motion.text>
          );
        })}
      </g>
    );
  }
);

SunburstLabels.displayName = "SunburstLabels";

"use client";

import { memo } from "react";

import { cn } from "cn";

import { ringOptions } from "./sunburst";
import { sunburstCssVars, useSunburstStable } from "./sunburst-context";

export interface SunburstCenterProps {
  /** Additional CSS class */
  className?: string;
}

export const SunburstCenter = memo(({ className }: SunburstCenterProps) => {
  const { focus, prevFocus, maxDepth, radius, zoomT, zoomTo, getColor } =
    useSunburstStable();

  const { centerR } = ringOptions(focus.depth, maxDepth, radius);

  const liveCenterR =
    centerR * zoomT +
    ringOptions(prevFocus.depth, maxDepth, radius).centerR * (1 - zoomT);

  if (liveCenterR <= 1) {
    return null;
  }

  const centerColor =
    focus.depth === 0
      ? sunburstCssVars.background
      : getColor(focus.categoryIndex);

  return (
    <circle
      className={cn(
        focus.parentId !== null && focus.parentId !== ""
          ? "cursor-pointer"
          : "cursor-default",
        className
      )}
      cx={0}
      cy={0}
      fill={centerColor}
      onClick={() => {
        if (focus.parentId !== null && focus.parentId !== "") {
          zoomTo(focus.parentId);
        }
      }}
      r={Math.max(liveCenterR - 2, 0)}
      stroke={sunburstCssVars.ring}
      strokeWidth={1}
    />
  );
});

SunburstCenter.displayName = "SunburstCenter";

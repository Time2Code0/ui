"use client";

import { useEffect, useState } from "react";

/**
 * Default grace period (ms) before a tooltip hides after hover ends. Bridges
 * gaps between adjacent targets (heatmap cells, choropleth features) so the
 * panel springs to the next target instead of fading out and back in.
 */
export const TOOLTIP_HIDE_DELAY_MS = 120;

/**
 * Delays showing (`showDelay`) and hiding (`hideDelay`) hover tooltip data.
 * Once visible, changes to another target apply immediately.
 *
 * Immediate updates are applied during render ("adjust state when props
 * change") and delayed ones from timers, so no state is set synchronously in
 * an effect (React Compiler `react-hooks/set-state-in-effect`).
 */
export function useDelayedTooltipData<T>(
  tooltipData: T | null,
  showDelay = 0,
  hideDelay = TOOLTIP_HIDE_DELAY_MS
) {
  const [displayData, setDisplayData] = useState<T | null>(null);
  const [prevTooltipData, setPrevTooltipData] = useState<T | null>(null);

  const isShowing = displayData !== null;

  if (prevTooltipData !== tooltipData) {
    setPrevTooltipData(tooltipData);

    if (tooltipData !== null) {
      if (isShowing || showDelay === 0) {
        setDisplayData(tooltipData);
      }
    } else if (hideDelay === 0) {
      setDisplayData(null);
    }
  }

  useEffect(() => {
    const timer =
      displayData === tooltipData
        ? undefined
        : setTimeout(
            () => {
              setDisplayData(tooltipData);
            },
            tooltipData === null ? hideDelay : showDelay
          );

    return () => {
      clearTimeout(timer);
    };
  }, [tooltipData, displayData, showDelay, hideDelay]);

  return displayData;
}

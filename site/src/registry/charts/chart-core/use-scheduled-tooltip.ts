"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface ScheduledTooltipControls<T> {
  clearTooltip: () => void;
  resetTooltipDedupe: () => void;
  scheduleTooltip: (tooltip: T, dedupeKey?: string) => void;
  setTooltipData: React.Dispatch<React.SetStateAction<T | null>>;
  tooltipData: T | null;
}

interface IndexedTooltip {
  activeDataKey?: string;
  index: number;
  x?: number;
}

function defaultDedupeKey({ activeDataKey, index, x }: IndexedTooltip) {
  const position = x === undefined ? index : `${index}:${Math.round(x)}`;

  return activeDataKey === undefined
    ? `${position}`
    : `${position}:${activeDataKey}`;
}

export function useScheduledTooltip<T extends IndexedTooltip>() {
  const [tooltipData, setTooltipData] = useState<T | null>(null);
  const lastKeyRef = useRef<string | null>(null);
  const pendingRef = useRef<T | null>(null);
  const rafRef = useRef<number | null>(null);
  const pendingKeyRef = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    },
    []
  );

  const commitTooltip = useCallback((tooltip: T, dedupeKey: string) => {
    if (dedupeKey === lastKeyRef.current) {
      return;
    }

    lastKeyRef.current = dedupeKey;
    setTooltipData(tooltip);
  }, []);

  const scheduleTooltip = useCallback(
    (tooltip: T, dedupeKey?: string) => {
      const key = dedupeKey ?? defaultDedupeKey(tooltip);
      pendingRef.current = tooltip;
      pendingKeyRef.current = key;

      if (key === lastKeyRef.current) {
        return;
      }

      if (rafRef.current !== null) {
        return;
      }

      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        const next = pendingRef.current;
        const nextKey = pendingKeyRef.current;

        if (next !== null && nextKey !== null && nextKey !== "") {
          commitTooltip(next, nextKey);
        }
      });
    },
    [commitTooltip]
  );

  const clearTooltip = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    pendingRef.current = null;
    pendingKeyRef.current = null;
    lastKeyRef.current = null;
    setTooltipData(null);
  }, []);

  const resetTooltipDedupe = useCallback(() => {
    lastKeyRef.current = null;
  }, []);

  return {
    clearTooltip,
    resetTooltipDedupe,
    scheduleTooltip,
    setTooltipData,
    tooltipData,
  };
}

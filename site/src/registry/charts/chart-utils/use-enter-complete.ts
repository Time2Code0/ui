"use client";

import type { MotionValue } from "motion/react";

import { useCallback, useState, useSyncExternalStore } from "react";

/**
 * Returns true once a mount-progress MotionValue reaches 1.
 * Use to swap animated MotionValue-driven props for static values after
 * enter completes — drops per-frame subscriptions during pan/hover.
 */
export function useEnterComplete(mountProgress: MotionValue<number>) {
  const subscribe = useCallback(
    (onStoreChange: () => void) => mountProgress.on("change", onStoreChange),
    [mountProgress]
  );

  const getSnapshot = () => mountProgress.get() >= 1;
  const reachedEnd = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const [latched, setLatched] = useState(reachedEnd);

  if (reachedEnd && !latched) {
    setLatched(true);
  }

  return latched || reachedEnd;
}

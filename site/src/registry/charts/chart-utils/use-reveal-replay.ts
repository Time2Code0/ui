"use client";

import { useEffect, useState } from "react";

function sameKeys(a: readonly unknown[], b: readonly unknown[]) {
  return a.length === b.length && a.every((value, i) => Object.is(value, b[i]));
}

/**
 * Enter-reveal lifecycle for charts without the loading phase machine.
 *
 * `isLoaded` turns true `delayMs` after mount (enables interaction and marks
 * the enter animation as done). Whenever a value in `replayKey` changes, the
 * chart resets to not-loaded and bumps `revealEpoch` so children replay their
 * enter animation. The reset is adjusted during render ("store previous props
 * in state") instead of in an effect, so a replay costs one render rather than
 * a commit plus a cascading re-render. While `hold` is true the timer does not
 * start (e.g. a loading skeleton waiting for data).
 */
export function useRevealReplay({
  delayMs,
  hold = false,
  replayKey,
}: {
  delayMs: number;
  hold?: boolean;
  replayKey: readonly unknown[];
}) {
  const [revealEpoch, setRevealEpoch] = useState(1);
  const [loadedEpoch, setLoadedEpoch] = useState(0);
  const [prevKey, setPrevKey] = useState(replayKey);

  if (!sameKeys(prevKey, replayKey)) {
    setPrevKey(replayKey);
    setRevealEpoch((n) => n + 1);
  }

  useEffect(() => {
    const timer = hold
      ? undefined
      : setTimeout(() => {
          setLoadedEpoch(revealEpoch);
        }, delayMs);

    return () => {
      clearTimeout(timer);
    };
  }, [delayMs, hold, revealEpoch]);

  return { isLoaded: loadedEpoch === revealEpoch, revealEpoch };
}

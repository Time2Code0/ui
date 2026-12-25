"use client";

import { useCallback, useSyncExternalStore } from "react";

const BREAKPOINTS = {
  "2xl": 1536,
  "3xl": 1600,
  "4xl": 2000,
  lg: 1024,
  md: 800,
  sm: 640,
  xl: 1280,
} as const;

type Breakpoint = keyof typeof BREAKPOINTS;

type BreakpointQuery =
  | Breakpoint
  | `max-${Breakpoint}`
  | `${Breakpoint}:max-${Breakpoint}`;

function isBreakpoint(value: string | number): value is Breakpoint {
  return Object.hasOwn(BREAKPOINTS, value);
}

function isMediaQueryInput(
  query: MediaQueryInput | string
): query is MediaQueryInput {
  return typeof query === "object";
}

function resolveMin(value: Breakpoint | number) {
  const px = isBreakpoint(value) ? BREAKPOINTS[value] : value;

  return `(min-width: ${px}px)`;
}

function resolveMax(value: Breakpoint | number) {
  const px = isBreakpoint(value) ? BREAKPOINTS[value] : value;

  return `(max-width: ${px - 1}px)`;
}

function parseMediaQueryInput(query: MediaQueryInput) {
  const parts: string[] = [];

  if (query.min !== undefined) {
    parts.push(resolveMin(query.min));
  }

  if (query.max !== undefined) {
    parts.push(resolveMax(query.max));
  }

  if (query.pointer === "coarse") {
    parts.push("(pointer: coarse)");
  }

  if (query.pointer === "fine") {
    parts.push("(pointer: fine)");
  }

  if (parts.length === 0) {
    return "(min-width: 0px)";
  }

  return parts.join(" and ");
}

function parseQuery(
  query: BreakpointQuery | MediaQueryInput | (string & Record<never, never>)
) {
  if (isMediaQueryInput(query)) {
    return parseMediaQueryInput(query);
  }

  if (query.startsWith("(")) {
    return query;
  }

  const parts: string[] = [];

  for (const segment of query.split(":")) {
    if (segment.startsWith("max-")) {
      const bp = segment.slice(4);

      if (isBreakpoint(bp)) {
        parts.push(resolveMax(bp));
      }
    } else if (isBreakpoint(segment)) {
      parts.push(resolveMin(segment));
    }
  }

  return parts.length > 0 ? parts.join(" and ") : query;
}

function getServerSnapshot() {
  return false;
}

export interface MediaQueryInput {
  max?: Breakpoint | number;
  min?: Breakpoint | number;
  /** Touch-like input (finger). Use "fine" for mouse/trackpad. */
  pointer?: "coarse" | "fine";
}

export function useMediaQuery(
  query: BreakpointQuery | MediaQueryInput | (string & Record<never, never>)
) {
  const mediaQuery = parseQuery(query);

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const mql = window.matchMedia(mediaQuery);
      mql.addEventListener("change", onStoreChange);

      return () => {
        mql.removeEventListener("change", onStoreChange);
      };
    },
    [mediaQuery]
  );

  const getSnapshot = useCallback(() => {
    if (typeof window === "undefined") {
      return false;
    }

    return window.matchMedia(mediaQuery).matches;
  }, [mediaQuery]);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useIsMobile() {
  return useMediaQuery("max-md");
}

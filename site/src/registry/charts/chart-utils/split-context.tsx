"use client";

import type { ReactNode } from "react";

import { createContext, use, useState } from "react";

function shallowEqual<Slice extends object>(a: Slice, b: Slice) {
  const aEntries = Object.entries(a);
  const bFields = new Map(Object.entries(b));

  return (
    aEntries.length === bFields.size &&
    aEntries.every(
      ([key, field]) => bFields.has(key) && Object.is(field, bFields.get(key))
    )
  );
}

function useShallowStable<T extends object>(value: T) {
  const [cached, setCached] = useState(value);

  if (cached !== value && !shallowEqual(cached, value)) {
    setCached(value);

    return value;
  }

  return cached;
}

interface SplitContextOptions<Hover extends object> {
  /** Lists every hover field; the remaining fields form the stable slice. */
  hoverKeys: { [K in keyof Required<Hover>]: true };
  /** Context name used in hook / provider names, e.g. `"Pie"`. */
  name: string;
  /** Chart components that render the provider, for the missing-provider error. */
  wrappers: string;
}

/**
 * Creates a chart context split into two providers: a stable slice (data,
 * scales, layout, animation state) and a hover slice that changes on pointer
 * movement. Consumers that only read the stable slice skip re-rendering on
 * every hover.
 */
export function createSplitContext<
  Stable extends object,
  Hover extends object,
>({ hoverKeys, name, wrappers }: SplitContextOptions<Hover>) {
  const StableContext = createContext<Stable | null>(null);
  const HoverContext = createContext<Hover | null>(null);

  function Provider({
    children,
    value,
  }: {
    children: ReactNode;
    value: Stable & Hover;
  }) {
    const fields = Object.entries(value);

    const stableSlice = Object.fromEntries(
      fields.filter(([key]) => !Object.hasOwn(hoverKeys, key))
    );

    const hoverSlice = Object.fromEntries(
      fields.filter(([key]) => Object.hasOwn(hoverKeys, key))
    );

    // SAFETY: `hoverKeys` lists every key of `Hover`, so the other keys of `value` form `Stable`.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- TypeScript can't type an object that is split by key
    const stable = useShallowStable(stableSlice) as Stable;
    // SAFETY: `hoverKeys` lists every key of `Hover`, and `value` holds them all.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- TypeScript can't type an object that is split by key
    const hover = useShallowStable(hoverSlice) as Hover;

    return (
      <StableContext.Provider value={stable}>
        <HoverContext.Provider value={hover}>{children}</HoverContext.Provider>
      </StableContext.Provider>
    );
  }

  Provider.displayName = `${name}Provider`;

  function useRequired<T>(context: React.Context<T | null>, hook: string) {
    const value = use(context);

    if (value === null) {
      throw new Error(
        `${hook} must be used within a ${name}Provider. ` +
          `Make sure your component is wrapped in ${wrappers}.`
      );
    }

    return value;
  }

  function useStable() {
    return useRequired(StableContext, `use${name}Stable`);
  }

  function useHover() {
    return useRequired(HoverContext, `use${name}Hover`);
  }

  return { Provider, useHover, useStable };
}

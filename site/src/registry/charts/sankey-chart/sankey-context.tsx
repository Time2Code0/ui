"use client";

import type { SankeyGraph, SankeyLink, SankeyNode } from "d3-sankey";
import type { Transition } from "motion/react";
import type { Dispatch, RefObject, SetStateAction } from "react";
import type { ChartValue } from "../chart-utils/chart-data";

import { createContext, use } from "react";

export interface Margin {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

export interface SankeyNodeDatum {
  category?: "source" | "landing" | "outcome";
  name: string;
  [key: string]: ChartValue;
}

export interface SankeyLinkDatum {
  source: number;
  target: number;
  value: number;
  [key: string]: ChartValue;
}

export interface SankeyTooltipData {
  data: SankeyNodeDatum | SankeyLinkDatum;
  linkIndex?: number;
  nodeIndex?: number;
  type: "node" | "link";
  x: number;
  y: number;
}

export interface SankeyContextValue {
  animationDuration: number;
  containerRef: RefObject<HTMLDivElement | null>;

  createPath: (link: SankeyLink<SankeyNodeDatum, SankeyLinkDatum>) => string;
  /** Motion enter transition (spring or cubic-bezier tween). */
  enterTransition?: Transition;
  graph: SankeyGraph<SankeyNodeDatum, SankeyLinkDatum>;
  height: number;
  hoveredLinkIndex: number | null;

  hoveredNodeIndex: number | null;
  innerHeight: number;
  innerWidth: number;

  isLoaded: boolean;
  links: SankeyLink<SankeyNodeDatum, SankeyLinkDatum>[];
  margin: Margin;

  mousePos: { x: number; y: number } | null;
  nodes: SankeyNode<SankeyNodeDatum, SankeyLinkDatum>[];
  /** Increments when enter animation should replay. */
  revealEpoch: number;
  setHoveredLinkIndex: (index: number | null) => void;
  setHoveredNodeIndex: (index: number | null) => void;
  setTooltipData: Dispatch<SetStateAction<SankeyTooltipData | null>>;

  tooltipData: SankeyTooltipData | null;

  width: number;
}

const SankeyContext = createContext<SankeyContextValue | null>(null);

export function SankeyProvider({
  children,
  value,
}: {
  children: React.ReactNode;
  value: SankeyContextValue;
}) {
  return (
    <SankeyContext.Provider value={value}>{children}</SankeyContext.Provider>
  );
}

export function useSankey() {
  const context = use(SankeyContext);

  if (!context) {
    throw new Error("useSankey must be used within a SankeyProvider");
  }

  return context;
}

export const sankeyCssVars = {
  background: "var(--color-background)",
  foreground: "var(--color-foreground)",
  linkColor: "var(--color-foreground-muted)",
  nodePrimary: "var(--color-chart-1)",
  nodeSecondary: "var(--color-chart-2)",
};

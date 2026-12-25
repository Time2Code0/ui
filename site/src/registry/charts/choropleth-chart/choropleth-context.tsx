"use client";

import type { Feature, FeatureCollection, GeoJSON, Geometry } from "geojson";
import type { Transition } from "motion/react";
import type { Dispatch, RefObject, SetStateAction } from "react";
import type { ChartValue } from "../chart-utils/chart-data";
import type { ChoroplethZoomInstance } from "./use-choropleth-zoom-state";

import { createContext, use, useMemo, useState } from "react";

import {
  CHART_SCALE_VARS,
  chartScaleCssVars,
} from "../chart-utils/color-scale";

interface ChoroplethZoomContextValue {
  zoom: ChoroplethZoomInstance | null;
}

export const ChoroplethZoomContext = createContext<ChoroplethZoomContextValue>({
  zoom: null,
});

export function useChoroplethZoom() {
  return use(ChoroplethZoomContext);
}

export interface Margin {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

export interface ChoroplethFeatureProperties {
  id?: string | number;
  name?: string;
  [key: string]: ChartValue;
}

export type ChoroplethFeature = Feature<Geometry, ChoroplethFeatureProperties>;

export interface ChoroplethTooltipData {
  feature: ChoroplethFeature;
  featureIndex: number;
  x: number;
  y: number;
}

export interface ChoroplethInteractionContextValue {
  hoveredFeatureIndex: number | null;
  setHoveredFeatureIndex: (index: number | null) => void;
  setTooltipData: Dispatch<SetStateAction<ChoroplethTooltipData | null>>;
  tooltipData: ChoroplethTooltipData | null;
}

export interface ChoroplethStableContextValue {
  animationDuration: number;

  containerRef: RefObject<HTMLDivElement | null>;
  enterTransition?: Transition;
  featureCollection: FeatureCollection<Geometry, ChoroplethFeatureProperties>;

  /** Precomputed SVG path strings — one per feature index. */
  featurePaths: readonly (string | null)[];
  features: ChoroplethFeature[];
  height: number;
  innerHeight: number;
  innerWidth: number;

  isLoaded: boolean;
  margin: Margin;

  pathGenerator: (feature: ChoroplethFeature) => string | undefined;

  projectPoint: (coords: [number, number]) => [number, number] | null;

  rawPathGenerator: (geo: GeoJSON) => string | null;
  revealEpoch: number;

  width: number;
}

export type ChoroplethContextValue = ChoroplethStableContextValue &
  ChoroplethInteractionContextValue;

const ChoroplethStableContext =
  createContext<ChoroplethStableContextValue | null>(null);

const ChoroplethInteractionContext =
  createContext<ChoroplethInteractionContextValue | null>(null);

export function ChoroplethStableProvider({
  children,
  value,
}: {
  children: React.ReactNode;
  value: ChoroplethStableContextValue;
}) {
  return (
    <ChoroplethStableContext.Provider value={value}>
      {children}
    </ChoroplethStableContext.Provider>
  );
}

export function ChoroplethInteractionShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [hoveredFeatureIndex, setHoveredFeatureIndex] = useState<number | null>(
    null
  );

  const [tooltipData, setTooltipData] = useState<ChoroplethTooltipData | null>(
    null
  );

  const interaction = useMemo<ChoroplethInteractionContextValue>(
    () => ({
      hoveredFeatureIndex,
      setHoveredFeatureIndex,
      setTooltipData,
      tooltipData,
    }),
    [hoveredFeatureIndex, tooltipData]
  );

  return (
    <ChoroplethInteractionContext.Provider value={interaction}>
      {children}
    </ChoroplethInteractionContext.Provider>
  );
}

export function ChoroplethProvider({
  children,
  value,
}: {
  children: React.ReactNode;
  value: ChoroplethContextValue;
}) {
  const stable = useMemo<ChoroplethStableContextValue>(
    () => ({
      animationDuration: value.animationDuration,
      containerRef: value.containerRef,
      enterTransition: value.enterTransition,
      featureCollection: value.featureCollection,
      featurePaths: value.featurePaths,
      features: value.features,
      height: value.height,
      innerHeight: value.innerHeight,
      innerWidth: value.innerWidth,
      isLoaded: value.isLoaded,
      margin: value.margin,
      pathGenerator: value.pathGenerator,
      projectPoint: value.projectPoint,
      rawPathGenerator: value.rawPathGenerator,
      revealEpoch: value.revealEpoch,
      width: value.width,
    }),
    [
      value.features,
      value.featureCollection,
      value.featurePaths,
      value.pathGenerator,
      value.rawPathGenerator,
      value.projectPoint,
      value.width,
      value.height,
      value.innerWidth,
      value.innerHeight,
      value.margin,
      value.containerRef,
      value.isLoaded,
      value.animationDuration,
      value.enterTransition,
      value.revealEpoch,
    ]
  );

  const interaction = useMemo<ChoroplethInteractionContextValue>(
    () => ({
      hoveredFeatureIndex: value.hoveredFeatureIndex,
      setHoveredFeatureIndex: value.setHoveredFeatureIndex,
      setTooltipData: value.setTooltipData,
      tooltipData: value.tooltipData,
    }),
    [
      value.hoveredFeatureIndex,
      value.setHoveredFeatureIndex,
      value.tooltipData,
      value.setTooltipData,
    ]
  );

  return (
    <ChoroplethStableProvider value={stable}>
      <ChoroplethInteractionContext.Provider value={interaction}>
        {children}
      </ChoroplethInteractionContext.Provider>
    </ChoroplethStableProvider>
  );
}

export function useChoroplethStable() {
  const context = use(ChoroplethStableContext);

  if (!context) {
    throw new Error(
      "useChoroplethStable must be used within a ChoroplethProvider"
    );
  }

  return context;
}

export function useChoroplethInteraction() {
  const context = use(ChoroplethInteractionContext);

  if (!context) {
    throw new Error(
      "useChoroplethInteraction must be used within a ChoroplethProvider"
    );
  }

  return context;
}

export function useChoropleth() {
  return { ...useChoroplethStable(), ...useChoroplethInteraction() };
}

export const choroplethCssVars = {
  background: "var(--color-background)",
  patternColor: chartScaleCssVars.patternColor,
  scale01: chartScaleCssVars.scale01,
  scale02: chartScaleCssVars.scale02,
  scale03: chartScaleCssVars.scale03,
  scale04: chartScaleCssVars.scale04,
  scale05: chartScaleCssVars.scale05,
  stroke: "color-mix(in oklab, var(--color-foreground) 10%, transparent)",
};

export const defaultChoroplethColors = [...CHART_SCALE_VARS];

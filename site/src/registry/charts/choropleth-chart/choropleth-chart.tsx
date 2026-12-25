"use client";

import type { FeatureCollection, GeoJSON, Geometry } from "geojson";
import type { Transition } from "motion/react";
import type { ReactNode } from "react";
import type {
  ChoroplethFeature,
  ChoroplethFeatureProperties,
  Margin,
} from "./choropleth-context";
import type {
  ChoroplethZoomInstance,
  ChoroplethZoomOptions,
  TransformMatrix,
} from "./use-choropleth-zoom-state";

import React, { memo, useCallback, useMemo, useRef } from "react";

import { cn } from "cn";
import { geoMercator, geoPath } from "d3-geo";

import {
  getComponentName,
  toChildList,
  withIndexKey,
} from "../chart-utils/chart-children";
import { ParentSize } from "../chart-utils/parent-size";
import { isObject, isString } from "../chart-utils/type-guards";
import { useRevealReplay } from "../chart-utils/use-reveal-replay";
import {
  ChoroplethInteractionShell,
  ChoroplethStableProvider,
  ChoroplethZoomContext,
  useChoroplethInteraction,
} from "./choropleth-context";
import { ChoroplethFeature as ChoroplethFeatureLayer } from "./choropleth-feature";
import { ChoroplethGraticule as ChoroplethGraticuleLayer } from "./choropleth-graticule";
import { ChoroplethTooltip as ChoroplethTooltipLayer } from "./choropleth-tooltip";
import { useChoroplethZoomState } from "./use-choropleth-zoom-state";

export interface ChoroplethChartProps {
  /** Animation duration in milliseconds. @default 800 */
  animationDuration?: number;
  /** Aspect ratio as "width / height". @default "16 / 9" */
  aspectRatio?: string;
  /** Center coordinates [longitude, latitude]. @default [0, 20] */
  center?: [number, number];
  /** Child components (ChoroplethFeature, ChoroplethGraticule, ChoroplethTooltip) */
  children: ReactNode;
  /** Additional class name for the container */
  className?: string;
  /** GeoJSON FeatureCollection data */
  data: FeatureCollection<Geometry, ChoroplethFeatureProperties>;
  /** Motion enter transition (spring or cubic-bezier tween). */
  enterTransition?: Transition;
  /** Initial zoom transform */
  initialZoom?: TransformMatrix;
  /** Chart margins @default { top: 0, right: 0, bottom: 0, left: 0 } */
  margin?: Partial<Margin>;
  revealSignature?: string;
  /** Projection scale. If not provided, auto-calculated based on width */
  scale?: number;
  /** Translate offset [x, y]. If not provided, auto-calculated to center */
  translate?: [number, number];
  /** Enable zoom and pan. @default false */
  zoomEnabled?: boolean;
  /** Maximum zoom scale. @default 4 */
  zoomMax?: number;
  /** Minimum zoom scale. @default 0.5 */
  zoomMin?: number;
}

const DEFAULT_MARGIN: Margin = { bottom: 0, left: 0, right: 0, top: 0 };

const SVG_COMPONENT_NAMES = new Set([
  "ChoroplethFeature",
  "ChoroplethGraticule",
  "ChoroplethTooltip",
]);

const SVG_COMPONENT_TYPES = new Set<React.ReactElement["type"]>([
  ChoroplethFeatureLayer,
  ChoroplethGraticuleLayer,
  ChoroplethTooltipLayer,
]);

function isMemoComponent(
  type: React.ReactElement["type"]
): type is React.ReactElement["type"] & { type: React.ReactElement["type"] } {
  return isObject(type) && "type" in type;
}

function resolveComponentType(type: React.ReactElement["type"]) {
  return isMemoComponent(type) ? type.type : type;
}

function isChoroplethSvgChild(type: React.ReactElement["type"]) {
  if (SVG_COMPONENT_TYPES.has(type)) {
    return true;
  }

  const resolved = resolveComponentType(type);

  if (resolved !== type && SVG_COMPONENT_TYPES.has(resolved)) {
    return true;
  }

  return (
    SVG_COMPONENT_NAMES.has(getComponentName(type)) ||
    SVG_COMPONENT_NAMES.has(getComponentName(resolved))
  );
}

const HTML_ELEMENTS = new Set(["div", "span", "button", "p", "a"]);

function separateChildren(children: ReactNode) {
  const svgChildren: React.ReactNode[] = [];
  const overlayChildren: React.ReactNode[] = [];

  for (const [index, node] of toChildList(children).entries()) {
    if (!React.isValidElement<object>(node)) {
      svgChildren.push(node);
      continue;
    }

    const child = withIndexKey(node, index);

    if (isChoroplethSvgChild(child.type)) {
      svgChildren.push(child);
    } else if (isString(child.type)) {
      if (HTML_ELEMENTS.has(child.type)) {
        overlayChildren.push(child);
      } else {
        svgChildren.push(child);
      }
    } else {
      overlayChildren.push(child);
    }
  }

  return { overlayChildren, svgChildren };
}

const DEFAULT_CENTER: [number, number] = [0, 20];

const DEFAULT_INITIAL_ZOOM: TransformMatrix = {
  scaleX: 1,
  scaleY: 1,
  skewX: 0,
  skewY: 0,
  translateX: 0,
  translateY: 0,
};

interface MercatorRenderProps {
  path: (geo: GeoJSON) => string | null;
  projection: (coords: [number, number]) => [number, number] | null | undefined;
}

function wheelZoomFactor(event: WheelEvent) {
  return event.deltaY > 0 ? 0.95 : 1.05;
}

function ChoroplethZoom({
  children,
  ...options
}: ChoroplethZoomOptions & {
  children: (zoom: ChoroplethZoomInstance) => ReactNode;
}) {
  const zoom = useChoroplethZoomState(options);

  return <>{children(zoom)}</>;
}

interface ChoroplethMercatorContentProps {
  animationDuration: number;
  containerRef: React.RefObject<HTMLDivElement | null>;
  data: FeatureCollection<Geometry, ChoroplethFeatureProperties>;
  enterTransition?: Transition;
  height: number;
  innerHeight: number;
  innerWidth: number;
  isLoaded: boolean;
  margin: Margin;
  mercator: MercatorRenderProps;
  overlayChildren: React.ReactNode[];
  revealEpoch: number;
  svgChildren: React.ReactNode[];
  width: number;
  zoom?: ChoroplethZoomInstance;
}

const ChoroplethSvg = memo(
  ({
    height,
    width,
    svgChildren,
    zoom,
  }: {
    height: number;
    width: number;
    svgChildren: React.ReactNode[];
    zoom?: ChoroplethZoomInstance;
  }) => {
    const { setHoveredFeatureIndex, setTooltipData } =
      useChoroplethInteraction();

    const handleMouseLeave = useCallback(() => {
      setHoveredFeatureIndex(null);
      setTooltipData(null);
    }, [setHoveredFeatureIndex, setTooltipData]);

    return (
      <svg
        aria-hidden="true"
        height={height}
        onMouseLeave={handleMouseLeave}
        ref={zoom?.containerRef}
        className={cn(
          "touch-none contain-content",
          zoom?.isDragging === true ? "cursor-grabbing" : "cursor-grab"
        )}
        width={width}
      >
        <g
          className={cn(
            zoom?.isDragging === true
              ? "transition-none"
              : // oxlint-disable-next-line shadcn/no-arbitrary-values -- the CSS keyword, Tailwind's own curve is a different one
                "transition-transform duration-180 ease-[ease-out]"
          )}
          transform={zoom ? zoom.toString() : undefined}
        >
          {svgChildren}
        </g>
      </svg>
    );
  }
);

ChoroplethSvg.displayName = "ChoroplethSvg";

const ChoroplethMercatorContent = memo(
  ({
    mercator,
    data,
    width,
    height,
    innerWidth,
    innerHeight,
    margin,
    animationDuration,
    enterTransition,
    revealEpoch,
    isLoaded,
    containerRef,
    svgChildren,
    overlayChildren,
    zoom,
  }: ChoroplethMercatorContentProps) => {
    const featurePaths = data.features.map(
      (feature) => mercator.path(feature) ?? null
    );

    const pathGenerator = useCallback(
      (feature: ChoroplethFeature) => mercator.path(feature) ?? undefined,
      [mercator]
    );

    const rawPathGenerator = useCallback(
      (geo: GeoJSON) => mercator.path(geo),
      [mercator]
    );

    const projectPoint = useCallback(
      (coords: [number, number]) => {
        const projected = mercator.projection(coords);

        if (!projected) {
          return null;
        }

        return projected;
      },
      [mercator]
    );

    const stableValue = useMemo(
      () => ({
        animationDuration,
        containerRef,
        enterTransition,
        featureCollection: data,
        featurePaths,
        features: data.features,
        height,
        innerHeight,
        innerWidth,
        isLoaded,
        margin,
        pathGenerator,
        projectPoint,
        rawPathGenerator,
        revealEpoch,
        width,
      }),
      [
        animationDuration,
        containerRef,
        data,
        enterTransition,
        featurePaths,
        height,
        innerHeight,
        innerWidth,
        isLoaded,
        margin,
        pathGenerator,
        projectPoint,
        rawPathGenerator,
        revealEpoch,
        width,
      ]
    );

    const zoomValue = useMemo(() => ({ zoom: zoom ?? null }), [zoom]);

    return (
      <ChoroplethZoomContext.Provider value={zoomValue}>
        <ChoroplethStableProvider value={stableValue}>
          <ChoroplethInteractionShell>
            <div className="relative size-full" ref={containerRef}>
              <ChoroplethSvg
                height={height}
                svgChildren={svgChildren}
                width={width}
                zoom={zoom}
              />
              {overlayChildren}
            </div>
          </ChoroplethInteractionShell>
        </ChoroplethStableProvider>
      </ChoroplethZoomContext.Provider>
    );
  }
);

ChoroplethMercatorContent.displayName = "ChoroplethMercatorContent";

function ChoroplethChartInner({
  data,
  width,
  height,
  margin,
  animationDuration,
  enterTransition,
  revealSignature = "",
  scale: scaleProp,
  center,
  translate: translateProp,
  zoomEnabled,
  zoomMin,
  zoomMax,
  initialZoom,
  children,
}: {
  data: FeatureCollection<Geometry, ChoroplethFeatureProperties>;
  width: number;
  height: number;
  margin: Margin;
  animationDuration: number;
  enterTransition?: Transition;
  revealSignature?: string;
  scale?: number;
  center: [number, number];
  translate?: [number, number];
  zoomEnabled: boolean;
  zoomMin: number;
  zoomMax: number;
  initialZoom: TransformMatrix;
  children: ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  const { isLoaded, revealEpoch } = useRevealReplay({
    delayMs: animationDuration,
    replayKey: [animationDuration, revealSignature],
  });

  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const scale = scaleProp ?? (innerWidth / 630) * 100;

  const translate = translateProp ?? [
    innerWidth / 2 + margin.left,
    innerHeight / 2 + margin.top + 50,
  ];

  const { svgChildren, overlayChildren } = useMemo(
    () => separateChildren(children),
    [children]
  );

  const [translateX, translateY] = translate;
  const [centerLon, centerLat] = center;

  const mercator = useMemo<MercatorRenderProps>(() => {
    const projection = geoMercator()
      .translate([translateX, translateY])
      .scale(scale)
      .center([centerLon, centerLat]);

    return { path: geoPath(projection), projection };
  }, [centerLat, centerLon, scale, translateX, translateY]);

  if (width < 10 || height < 10) {
    return null;
  }

  const mercatorContentProps = {
    animationDuration,
    containerRef,
    data,
    enterTransition,
    height,
    innerHeight,
    innerWidth,
    isLoaded,
    margin,
    overlayChildren,
    revealEpoch,
    svgChildren,
    width,
  };

  const content = (zoom?: ChoroplethZoomInstance) => (
    <ChoroplethMercatorContent
      {...mercatorContentProps}
      mercator={mercator}
      zoom={zoom}
    />
  );

  if (!zoomEnabled) {
    return content();
  }

  return (
    <ChoroplethZoom
      height={height}
      initialTransformMatrix={initialZoom}
      scaleMax={zoomMax}
      scaleMin={zoomMin}
      wheelDelta={wheelZoomFactor}
      width={width}
    >
      {content}
    </ChoroplethZoom>
  );
}

export function ChoroplethChart({
  data,
  margin: marginProp,
  animationDuration = 800,
  enterTransition,
  revealSignature,
  aspectRatio = "16 / 9",
  scale,
  center = DEFAULT_CENTER,
  translate,
  zoomEnabled = false,
  zoomMin = 0.5,
  zoomMax = 4,
  initialZoom = DEFAULT_INITIAL_ZOOM,
  className = "",
  children,
}: ChoroplethChartProps) {
  const margin = { ...DEFAULT_MARGIN, ...marginProp };

  const aspectRatioStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-aspect-ratio": aspectRatio,
  };

  return (
    <div
      className={cn("relative aspect-(--chart-aspect-ratio) w-full", className)}
      style={aspectRatioStyle}
    >
      <ParentSize debounceTime={10}>
        {({ width, height }) =>
          width > 0 && height > 0 ? (
            <ChoroplethChartInner
              animationDuration={animationDuration}
              center={center}
              data={data}
              enterTransition={enterTransition}
              height={height}
              initialZoom={initialZoom}
              margin={margin}
              revealSignature={revealSignature}
              scale={scale}
              translate={translate}
              width={width}
              zoomEnabled={zoomEnabled}
              zoomMax={zoomMax}
              zoomMin={zoomMin}
            >
              {children}
            </ChoroplethChartInner>
          ) : null
        }
      </ParentSize>
    </div>
  );
}

ChoroplethChart.displayName = "ChoroplethChart";

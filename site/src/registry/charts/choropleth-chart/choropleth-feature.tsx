"use client";

import type { ChoroplethFeature as ChoroplethFeatureType } from "./choropleth-context";

import { memo, useCallback, useMemo } from "react";

import { geoCentroid } from "d3-geo";
import { motion, useTransform } from "motion/react";

import { useEnterComplete } from "../chart-utils/use-enter-complete";
import { useMountProgress } from "../chart-utils/use-mount-progress";
import {
  defaultChoroplethColors,
  useChoroplethInteraction,
  useChoroplethStable,
} from "./choropleth-context";

export interface ChoroplethFeatureProps {
  /** Opacity when another feature is hovered @default 0.4 */
  fadedOpacity?: number;
  /** Fill color for all features (overrides `getFeatureColor`) */
  fill?: string;
  /** Custom color function */
  getFeatureColor?: (feature: ChoroplethFeatureType, index: number) => string;
  /** Return a pattern ID for a feature */
  getFeaturePattern?: (
    feature: ChoroplethFeatureType,
    index: number
  ) => string | null | undefined;
  /**
   * Pattern definitions, e.g. `PatternLines` from `@/components/charts/patterns/lines`
   */
  patterns?: React.ReactNode;
  /** Stroke color for borders @default var(--color-background) */
  stroke?: string;
  /** Border stroke width @default 0.5 */
  strokeWidth?: number;
}

interface FeatureRecord {
  centroid: { x: number; y: number } | null;
  feature: ChoroplethFeatureType;
  fill: string;
  index: number;
  path: string;
}

function resolveFeatureFill(
  feature: ChoroplethFeatureType,
  index: number,
  fill: string | undefined,
  getFeatureColor: ChoroplethFeatureProps["getFeatureColor"],
  getFeaturePattern: ChoroplethFeatureProps["getFeaturePattern"]
) {
  const patternId = getFeaturePattern?.(feature, index);

  if ((patternId ?? "") !== "") {
    return `url(#${patternId})`;
  }

  if (fill !== undefined && fill !== "") {
    return fill;
  }

  if (getFeatureColor) {
    return getFeatureColor(feature, index);
  }

  return (
    defaultChoroplethColors[index % defaultChoroplethColors.length] ??
    "var(--color-chart-1)"
  );
}

const StaticFeatureLayer = memo(
  ({
    records,
    stroke,
    strokeWidth,
    baseOpacity,
    dimOpacity,
    hoveredIndex,
    onFeatureEnter,
    onFeatureLeave,
  }: {
    records: FeatureRecord[];
    stroke: string;
    strokeWidth: number;
    baseOpacity: number;
    dimOpacity: number;
    hoveredIndex: number | null;
    onFeatureEnter: (record: FeatureRecord) => void;
    onFeatureLeave: () => void;
  }) => {
    const isDimmed = hoveredIndex !== null;

    if (!isDimmed) {
      return (
        <g opacity={baseOpacity}>
          {records.map((record) => (
            <path
              className="cursor-pointer"
              d={record.path}
              fill={record.fill}
              key={`base-${record.index}`}
              onMouseEnter={() => {
                onFeatureEnter(record);
              }}
              onMouseLeave={onFeatureLeave}
              stroke={stroke}
              strokeWidth={strokeWidth}
            />
          ))}
        </g>
      );
    }

    const highlighted = records.find((record) => record.index === hoveredIndex);

    return (
      <>
        <g
          opacity={dimOpacity}
          // oxlint-disable-next-line shadcn/no-arbitrary-values -- the CSS keyword, Tailwind's own curve is a different one
          className="transition-opacity duration-180 ease-[ease-out]"
        >
          {records
            .filter((record) => record.index !== hoveredIndex)
            .map((record) => (
              <path
                className="cursor-pointer"
                d={record.path}
                fill={record.fill}
                key={`base-${record.index}`}
                onMouseEnter={() => {
                  onFeatureEnter(record);
                }}
                onMouseLeave={onFeatureLeave}
                stroke={stroke}
                strokeWidth={strokeWidth}
              />
            ))}
        </g>
        {highlighted ? (
          <path
            // oxlint-disable-next-line shadcn/no-arbitrary-values -- the CSS keyword, Tailwind's own curve is a different one
            className="cursor-pointer transition-opacity duration-180 ease-[ease-out]"
            d={highlighted.path}
            fill={highlighted.fill}
            key={`highlight-${highlighted.index}`}
            onMouseEnter={() => {
              onFeatureEnter(highlighted);
            }}
            onMouseLeave={onFeatureLeave}
            opacity={1}
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
        ) : null}
      </>
    );
  }
);

StaticFeatureLayer.displayName = "StaticFeatureLayer";

const EnterFeatureLayer = memo(
  ({
    records,
    stroke,
    strokeWidth,
    baseOpacity,
    dimOpacity,
    hoveredIndex,
    onFeatureEnter,
    onFeatureLeave,
    revealEpoch,
  }: {
    records: FeatureRecord[];
    stroke: string;
    strokeWidth: number;
    baseOpacity: number;
    dimOpacity: number;
    hoveredIndex: number | null;
    onFeatureEnter: (record: FeatureRecord) => void;
    onFeatureLeave: () => void;
    revealEpoch: number;
  }) => {
    const { enterTransition, animationDuration } = useChoroplethStable();

    const mountProgress = useMountProgress(
      enterTransition,
      0,
      `choropleth-layer-${revealEpoch}`
    );

    const enterComplete = useEnterComplete(mountProgress);
    const layerOpacity = useTransform(mountProgress, (t) => t * baseOpacity);

    if (enterComplete) {
      return (
        <StaticFeatureLayer
          baseOpacity={baseOpacity}
          dimOpacity={dimOpacity}
          hoveredIndex={hoveredIndex}
          onFeatureEnter={onFeatureEnter}
          onFeatureLeave={onFeatureLeave}
          records={records}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      );
    }

    return (
      <motion.g
        key={`enter-${revealEpoch}`}
        opacity={layerOpacity}
        transition={{
          duration: animationDuration / 1000,
          ease: "easeOut",
        }}
      >
        {records.map((record) => (
          <path
            className="cursor-pointer"
            d={record.path}
            fill={record.fill}
            key={`enter-${record.index}`}
            onMouseEnter={() => {
              onFeatureEnter(record);
            }}
            onMouseLeave={onFeatureLeave}
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
        ))}
      </motion.g>
    );
  }
);

EnterFeatureLayer.displayName = "EnterFeatureLayer";

export const ChoroplethFeature = memo(
  ({
    fill,
    stroke = "var(--color-background)",
    strokeWidth = 0.5,
    fadedOpacity = 0.4,
    getFeatureColor,
    patterns,
    getFeaturePattern,
  }: ChoroplethFeatureProps) => {
    const {
      features,
      featurePaths,
      pathGenerator,
      projectPoint,
      isLoaded,
      revealEpoch,
      width,
      height,
    } = useChoroplethStable();

    const { hoveredFeatureIndex, setHoveredFeatureIndex, setTooltipData } =
      useChoroplethInteraction();

    const featureCentroids = useMemo(
      () =>
        features.map((feature) => {
          try {
            const centroid = geoCentroid(feature);

            if (!centroid.some(Number.isNaN)) {
              const projected = projectPoint(centroid);

              if (projected) {
                const padding = 60;

                return {
                  x: Math.max(padding, Math.min(width - padding, projected[0])),
                  y: Math.max(
                    padding,
                    Math.min(height - padding, projected[1])
                  ),
                };
              }
            }
          } catch {
            return null;
          }

          return null;
        }),
      [features, projectPoint, width, height]
    );

    const records = useMemo(() => {
      const items: FeatureRecord[] = [];

      for (let index = 0; index < features.length; index += 1) {
        const feature = features[index];

        if (!feature) {
          continue;
        }

        const path = featurePaths[index] ?? pathGenerator(feature);

        if (path === undefined || path === "") {
          continue;
        }

        items.push({
          centroid: featureCentroids[index] ?? null,
          feature,
          fill: resolveFeatureFill(
            feature,
            index,
            fill,
            getFeatureColor,
            getFeaturePattern
          ),
          index,
          path,
        });
      }

      return items;
    }, [
      featureCentroids,
      featurePaths,
      features,
      fill,
      getFeatureColor,
      getFeaturePattern,
      pathGenerator,
    ]);

    const handleFeatureEnter = useCallback(
      (record: FeatureRecord) => {
        setHoveredFeatureIndex(record.index);
        setTooltipData({
          feature: record.feature,
          featureIndex: record.index,
          x: record.centroid?.x ?? width / 2,
          y: record.centroid?.y ?? height / 2,
        });
      },
      [height, setHoveredFeatureIndex, setTooltipData, width]
    );

    const handleFeatureLeave = useCallback(() => {
      setHoveredFeatureIndex(null);
      setTooltipData(null);
    }, [setHoveredFeatureIndex, setTooltipData]);

    const layerProps = {
      baseOpacity: 0.85,
      dimOpacity: fadedOpacity,
      hoveredIndex: hoveredFeatureIndex,
      onFeatureEnter: handleFeatureEnter,
      onFeatureLeave: handleFeatureLeave,
      records,
      stroke,
      strokeWidth,
    };

    return (
      <g data-slot="choropleth-features">
        {Boolean(patterns) && <defs>{patterns}</defs>}
        {isLoaded ? (
          <StaticFeatureLayer {...layerProps} />
        ) : (
          <EnterFeatureLayer {...layerProps} revealEpoch={revealEpoch} />
        )}
      </g>
    );
  }
);

ChoroplethFeature.displayName = "ChoroplethFeature";

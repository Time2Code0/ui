"use client";

import type { TooltipRow } from "../chart-tooltip/tooltip-content";
import type { ChoroplethFeature } from "./choropleth-context";

import { TooltipBox } from "../chart-tooltip/tooltip-box";
import { TooltipContent } from "../chart-tooltip/tooltip-content";
import {
  TOOLTIP_HIDE_DELAY_MS,
  useDelayedTooltipData,
} from "../chart-tooltip/use-delayed-tooltip-data";
import { intFmt } from "../chart-utils/formatters";
import {
  useChoroplethInteraction,
  useChoroplethStable,
  useChoroplethZoom,
} from "./choropleth-context";

export interface ChoroplethTooltipProps {
  /**
   * Tooltip panel background color (CSS variable or color value).
   * @default var(--color-background)
   */
  backgroundColor?: string;
  /** Custom class name */
  className?: string;
  /** Custom content renderer for feature tooltips */
  content?: (props: {
    feature: ChoroplethFeature;
    index: number;
  }) => React.ReactNode;
  /** Fade the panel out when hover ends. @default true */
  exit?: boolean;
  /** Value formatter function */
  formatValue?: (value: number) => string;
  /** Get the display name for a feature. @default (feature) => feature.properties.name */
  getFeatureName?: (feature: ChoroplethFeature, index: number) => string;
  /** Get the value for a feature (for display in tooltip) */
  getFeatureValue?: (
    feature: ChoroplethFeature,
    index: number
  ) => number | undefined;
  /**
   * Grace period before hiding when the pointer leaves a feature (ms).
   * Bridges border gaps so the panel springs to the next feature instead of
   * fading out and back in.
   * @default 120
   */
  hideDelay?: number;
  /** Inline styles for the tooltip panel (background, blur, etc.). */
  panelStyle?: React.CSSProperties;
  /** Label for the value row. @default "Value" */
  valueLabel?: string;
}

const getDefaultFeatureName = (feature: ChoroplethFeature, index: number) =>
  feature.properties?.name ?? `Feature ${index}`;

function ChoroplethFeatureContent({
  feature,
  formatValue = intFmt,
  getFeatureName = getDefaultFeatureName,
  getFeatureValue,
  index,
  valueLabel = "Value",
}: Pick<
  ChoroplethTooltipProps,
  "formatValue" | "getFeatureName" | "getFeatureValue" | "valueLabel"
> & {
  feature: ChoroplethFeature;
  index: number;
}) {
  const value = getFeatureValue?.(feature, index);

  const rows: TooltipRow[] =
    value === undefined
      ? []
      : [
          {
            color: "var(--color-chart-1)",
            label: valueLabel,
            value: formatValue(value),
          },
        ];

  return <TooltipContent rows={rows} title={getFeatureName(feature, index)} />;
}

export function ChoroplethTooltip({
  content,
  formatValue,
  getFeatureName,
  getFeatureValue,
  valueLabel,
  className = "",
  panelStyle,
  backgroundColor,
  exit = true,
  hideDelay = TOOLTIP_HIDE_DELAY_MS,
}: ChoroplethTooltipProps) {
  const { containerRef, width, height, features } = useChoroplethStable();
  const { tooltipData: hoverData } = useChoroplethInteraction();
  const tooltipData = useDelayedTooltipData(hoverData, 0, hideDelay);
  const { zoom } = useChoroplethZoom();

  const feature = tooltipData ? features[tooltipData.featureIndex] : undefined;

  let x = tooltipData?.x ?? 0;
  let y = tooltipData?.y ?? 0;

  if (tooltipData && zoom) {
    ({ x, y } = zoom.applyToPoint({ x, y }));
  }

  let body: React.ReactNode = null;

  if (tooltipData && feature) {
    const index = tooltipData.featureIndex;

    body = content ? (
      content({ feature, index })
    ) : (
      <ChoroplethFeatureContent
        feature={feature}
        formatValue={formatValue}
        getFeatureName={getFeatureName}
        getFeatureValue={getFeatureValue}
        index={index}
        valueLabel={valueLabel}
      />
    );
  }

  return (
    <TooltipBox
      backgroundColor={backgroundColor}
      className={className}
      containerHeight={height}
      containerRef={containerRef}
      containerWidth={width}
      exit={exit}
      panelStyle={panelStyle}
      visible={Boolean(tooltipData && feature)}
      x={x}
      y={y}
    >
      {body}
    </TooltipBox>
  );
}

ChoroplethTooltip.displayName = "ChoroplethTooltip";

"use client";

import type { ChoroplethFeature } from "@/registry/charts/choropleth-chart/choropleth-context";

import { MinusSignIcon, PlusSignIcon } from "@hugeicons/core-free-icons";

import { ChoroplethChart } from "@/registry/charts/choropleth-chart/choropleth-chart";
import {
  choroplethCssVars,
  useChoroplethZoom,
} from "@/registry/charts/choropleth-chart/choropleth-context";
import { ChoroplethFeature as ChoroplethFeatureComponent } from "@/registry/charts/choropleth-chart/choropleth-feature";
import { ChoroplethTooltip } from "@/registry/charts/choropleth-chart/choropleth-tooltip";
import { useWorldDataStandalone } from "@/registry/charts/choropleth-chart/use-world-data";
import { Button } from "@/registry/ui/button";
import { Icon } from "@/registry/ui/icon";

const visitorsByCountry = new Map(
  Object.entries({
    Argentina: 3,
    Australia: 6,
    Austria: 1,
    Belgium: 2,
    Brazil: 7,
    Canada: 8,
    Denmark: 1,
    Finland: 1,
    France: 9,
    Germany: 17,
    India: 11,
    Indonesia: 2,
    Ireland: 3,
    Italy: 6,
    Japan: 4,
    Mexico: 5,
    Netherlands: 5,
    "New Zealand": 1,
    Norway: 2,
    Philippines: 3,
    Poland: 4,
    Portugal: 2,
    "South Africa": 4,
    Spain: 3,
    Sweden: 3,
    Switzerland: 2,
    Thailand: 2,
    "United Kingdom": 12,
    "United States": 18,
    Vietnam: 1,
  })
);

function getVisitorColor(feature: ChoroplethFeature) {
  const name = feature.properties?.name ?? "";
  const visitors = visitorsByCountry.get(name);

  if (visitors === undefined || visitors === 0) {
    return choroplethCssVars.scale01;
  }

  if (visitors >= 17) {
    return choroplethCssVars.scale05;
  }

  if (visitors >= 9) {
    return choroplethCssVars.scale04;
  }

  if (visitors >= 5) {
    return choroplethCssVars.scale03;
  }

  return choroplethCssVars.scale02;
}

function getVisitorValue(feature: ChoroplethFeature) {
  const name = feature.properties?.name ?? "";

  return visitorsByCountry.get(name);
}

function AnalyticsZoomControls() {
  const { zoom } = useChoroplethZoom();

  if (!zoom) {
    return null;
  }

  return (
    <div className="absolute inset-e-4 bottom-4 flex flex-col gap-1">
      <div className="flex rounded-lg shadow-md">
        <Button
          aria-label="Zoom in"
          onClick={() => {
            zoom.scale({ scaleX: 1.2, scaleY: 1.2 });
          }}
          size="icon-xl"
          variant="secondary"
        >
          <Icon className="size-5" icon={PlusSignIcon} />
        </Button>
      </div>
      <div className="flex rounded-lg shadow-md">
        <Button
          aria-label="Zoom out"
          onClick={() => {
            zoom.scale({ scaleX: 0.8, scaleY: 0.8 });
          }}
          size="icon-xl"
          variant="secondary"
        >
          <Icon className="size-5" icon={MinusSignIcon} />
        </Button>
      </div>
    </div>
  );
}

const legendItems = [
  { color: choroplethCssVars.scale01, label: "No data" },
  { color: choroplethCssVars.scale02, label: "1-4" },
  { color: choroplethCssVars.scale03, label: "5-8" },
  { color: choroplethCssVars.scale04, label: "9-16" },
  { color: choroplethCssVars.scale05, label: "17+" },
];

export function Particle() {
  const { worldData, isLoading } = useWorldDataStandalone();

  if (isLoading) {
    return (
      <div className="flex h-full min-h-75 items-center justify-center">
        <div className="animate-pulse text-foreground-muted">
          Loading map data…
        </div>
      </div>
    );
  }

  if (!worldData) {
    return (
      <div className="flex h-full min-h-75 items-center justify-center">
        <div className="text-destructive-foreground">
          Failed to load map data
        </div>
      </div>
    );
  }

  return (
    <ChoroplethChart aspectRatio="16 / 9" data={worldData} zoomEnabled>
      <ChoroplethFeatureComponent getFeatureColor={getVisitorColor} />
      <ChoroplethTooltip
        getFeatureValue={getVisitorValue}
        valueLabel="Unique Visitors"
      />
      <AnalyticsZoomControls />
      <div className="absolute inset-s-4 bottom-4 flex flex-col gap-1.5 rounded-lg bg-background/90 p-3 text-xs backdrop-blur-sm">
        <span className="font-medium text-foreground-muted">
          Unique Visitors
        </span>
        {legendItems.map((item) => {
          const colorStyle: React.CSSProperties &
            Record<`--${string}`, string | number> = {
            "--background-color": item.color,
          };

          return (
            <div className="flex items-center gap-2" key={item.label}>
              <div
                className="size-3 rounded-full bg-(--background-color)"
                style={colorStyle}
              />
              <span className="text-foreground">{item.label}</span>
            </div>
          );
        })}
      </div>
    </ChoroplethChart>
  );
}

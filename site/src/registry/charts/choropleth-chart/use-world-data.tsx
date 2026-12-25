"use client";

import type { FeatureCollection, Geometry } from "geojson";
import type { ReactNode } from "react";
import type { GeometryCollection, Topology } from "topojson-specification";
import type { ChartValue } from "../chart-utils/chart-data";

import { createContext, use, useEffect, useMemo, useState } from "react";

import { feature } from "topojson-client";

import { isObject } from "../chart-utils/type-guards";

interface CountryProperties {
  name: string;
  [key: string]: ChartValue;
}

interface WorldTopology extends Topology {
  objects: {
    [key: string]: GeometryCollection<CountryProperties>;
  };
}

const WORLD_DATA_URL =
  "https://raw.githubusercontent.com/subyfly/topojson/refs/heads/master/world-countries.json";

let globalWorldDataCache: FeatureCollection<
  Geometry,
  CountryProperties
> | null = null;

let globalFetchPromise: Promise<FeatureCollection<
  Geometry,
  CountryProperties
> | null> | null = null;

function isWorldTopology(value: unknown): value is WorldTopology {
  return (
    isObject(value) &&
    "type" in value &&
    value.type === "Topology" &&
    "objects" in value &&
    isObject(value.objects)
  );
}

async function fetchWorldData() {
  if (globalWorldDataCache) {
    return globalWorldDataCache;
  }

  if (globalFetchPromise) {
    return await globalFetchPromise;
  }

  globalFetchPromise = (async () => {
    try {
      const response = await fetch(WORLD_DATA_URL);
      const topology: unknown = await response.json();

      if (!isWorldTopology(topology)) {
        throw new Error("The response isn't a topology");
      }

      const [objectKey] = Object.keys(topology.objects);

      if (objectKey === undefined || objectKey === "") {
        throw new Error("No objects found in topology");
      }

      const geoObject = topology.objects[objectKey];

      if (!geoObject) {
        throw new Error("Object not found in topology");
      }

      const geojson = feature(topology, geoObject);

      globalWorldDataCache = geojson;

      return geojson;
    } catch (error) {
      console.error("Failed to fetch world data:", error);

      return null;
    }
  })();

  return await globalFetchPromise;
}

interface WorldDataContextValue {
  isLoading: boolean;
  worldData: FeatureCollection<Geometry, CountryProperties> | null;
}

const WorldDataContext = createContext<WorldDataContextValue>({
  isLoading: true,
  worldData: null,
});

export function useWorldDataStandalone() {
  const [worldData, setWorldData] = useState(globalWorldDataCache);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const data = await fetchWorldData();

      if (!cancelled) {
        setWorldData(data);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  return useMemo<WorldDataContextValue>(
    () => ({ isLoading: worldData === null, worldData }),
    [worldData]
  );
}

export function WorldDataProvider({ children }: { children: ReactNode }) {
  const worldData = useWorldDataStandalone();

  return (
    <WorldDataContext.Provider value={worldData}>
      {children}
    </WorldDataContext.Provider>
  );
}

export function useWorldData() {
  return use(WorldDataContext);
}

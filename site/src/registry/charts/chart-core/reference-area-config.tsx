"use client";

import type { ReactNode } from "react";
import type { ChartChildProps } from "../chart-utils/chart-children";

import { createContext, use } from "react";

import {
  getChartChildName,
  walkChartChildren,
} from "../chart-utils/chart-children";
import { normalizeYAxisId } from "./y-axis-scales";

export interface ReferenceAreaConfig {
  axisLabelColor?: string;
  y1?: number;
  y2?: number;
  yAxisId: string;
}

interface ReferenceAreaConfigProps extends ChartChildProps {
  axisLabelColor?: string;
  y1?: number;
  y2?: number;
  yAxisId?: string | number;
}

/** Collect {@link ReferenceArea} props from chart children for axis label styling. */
export function extractReferenceAreaConfigs(children: ReactNode) {
  const configs: ReferenceAreaConfig[] = [];
  walkChartChildren<ReferenceAreaConfigProps>(children, (child) => {
    if (getChartChildName(child) !== "ReferenceArea") {
      return false;
    }

    const { axisLabelColor, y1, y2, yAxisId } = child.props;

    configs.push({
      axisLabelColor,
      y1,
      y2,
      yAxisId: normalizeYAxisId(yAxisId),
    });

    return true;
  });

  return configs;
}

export interface ReferenceAreaRegistrationContextValue {
  registerReferenceArea: (id: string, config: ReferenceAreaConfig) => void;
  unregisterReferenceArea: (id: string) => void;
}

export const ReferenceAreaRegistrationContext =
  createContext<ReferenceAreaRegistrationContextValue | null>(null);

export function useReferenceAreaRegistration() {
  return use(ReferenceAreaRegistrationContext);
}

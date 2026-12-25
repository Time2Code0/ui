"use client";

import type { PieData } from "@/registry/charts/pie-chart/pie-context";

import { useState } from "react";

import { PieCenter } from "@/registry/charts/pie-chart/pie-center";
import { PieChart } from "@/registry/charts/pie-chart/pie-chart";
import { PieSlice } from "@/registry/charts/pie-chart/pie-slice";

const salesData: PieData[] = [
  { color: "#0ea5e9", label: "Electronics", value: 4250 },
  { color: "#a855f7", label: "Clothing", value: 3120 },
  { color: "#f59e0b", label: "Food", value: 2100 },
  { color: "#10b981", label: "Home", value: 1580 },
  { color: "#ef4444", label: "Other", value: 1050 },
];

/**
 * Donut with custom center content
 */
export function Particle() {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <PieChart
      data={salesData}
      hoveredIndex={hoveredIndex}
      innerRadius={80}
      onHoverChange={setHoveredIndex}
      size={300}
    >
      {salesData.map((item, index) => (
        <PieSlice index={index} key={item.label} />
      ))}
      <PieCenter>
        {({ value, label, isHovered, data }) => {
          const valueStyle: React.CSSProperties &
            Record<`--${string}`, string | number> = {
            "--value-color": (isHovered ? data.color : undefined) ?? "inherit",
          };

          return (
            <div className="text-center">
              <div
                className="text-3xl font-bold text-(--value-color)"
                style={valueStyle}
              >
                {value.toLocaleString()}
              </div>
              <div className="text-sm text-foreground-muted">{label}</div>
              {isHovered && (
                <div className="mt-1 text-xs text-foreground-muted">
                  {(
                    (data.value / salesData.reduce((s, d) => s + d.value, 0)) *
                    100
                  ).toFixed(1)}
                  % of total
                </div>
              )}
            </div>
          );
        }}
      </PieCenter>
    </PieChart>
  );
}

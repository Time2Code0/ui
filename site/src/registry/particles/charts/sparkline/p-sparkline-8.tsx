"use client";

import type { ReactNode } from "react";

import { cn } from "cn";

import { LineSparkline } from "@/registry/charts/sparkline/sparkline";

function GalleryShell({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-2xl px-2 py-6", className)}>
      {children}
    </div>
  );
}

const hoverFeels = [
  { label: "Spring (default)", props: {} },
  {
    label: "Snappy — stiffness 600, damping 45",
    props: { springConfig: { damping: 45, stiffness: 600 } },
  },
  { label: "No spring", props: { hoverTransition: false } },
] as const;

function sparklineGalleryData(
  seed: number,
  length = 24,
  base = 100,
  trend = 1.5
) {
  return Array.from({ length }, (_, i) => ({
    day: `Day ${i + 1}`,
    value: Math.round(
      base +
        trend * i +
        Math.sin(i * 0.7 + seed) * base * 0.12 +
        Math.cos(i * 1.9 + seed * 2) * base * 0.06
    ),
  }));
}

const revenue = sparklineGalleryData(1, 24, 4200, 40);

export function Particle() {
  return (
    <GalleryShell className="grid gap-6 sm:grid-cols-3">
      {hoverFeels.map((feel) => (
        <div className="flex flex-col gap-2" key={feel.label}>
          <span className="text-xs text-foreground-muted">{feel.label}</span>
          <LineSparkline
            data={revenue}
            dataKey="value"
            height={48}
            {...feel.props}
          />
        </div>
      ))}
    </GalleryShell>
  );
}

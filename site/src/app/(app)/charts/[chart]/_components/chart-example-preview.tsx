import type { ReactNode, Ref } from "react";

import { cn } from "cn";

export const chartExamplePreviewLayouts = [
  "cartesian",
  "time-series",
  "compact",
  "funnel",
  "wide",
  "heatmap",
  "inline",
] as const;

export type ChartExamplePreviewLayout =
  (typeof chartExamplePreviewLayouts)[number];

const cartesianChartMobileAspectClassName =
  // oxlint-disable-next-line outtrue/no-important -- the gallery overrides the aspect ratio that an example sets on its own chart
  "max-lg:[&_.relative.w-full]:!aspect-[3/2]";

const timeSeriesChartAspectClassName =
  // oxlint-disable-next-line outtrue/no-important -- the gallery overrides the aspect ratio that an example sets on its own chart
  "lg:[&_.relative.w-full]:!aspect-[4/1] [&_.relative.w-full.touch-none]:!h-auto";

const cartesianFrame = cn(
  "flex w-full flex-col justify-center",
  cartesianChartMobileAspectClassName
);

const compactFrame = cn(
  "flex w-full items-center justify-center",
  "[&_.relative.aspect-square]:mx-auto [&_.relative.aspect-square]:w-full"
);

const compactHero =
  "[&_.relative.aspect-square]:max-w-[min(100%,480px)] sm:[&_.relative.aspect-square]:max-w-110";

const compactExample =
  "[&_.relative.aspect-square]:max-w-[min(100%,300px)] sm:[&_.relative.aspect-square]:max-w-65";

const frameClassNames = {
  cartesian: {
    example: cn(cartesianFrame, "min-h-50 sm:min-h-55 lg:min-h-0"),
    hero: cn(cartesianFrame, "min-h-55 sm:min-h-65 lg:min-h-75"),
  },
  compact: {
    example: cn(compactFrame, compactExample),
    hero: cn(compactFrame, compactHero),
  },
  funnel: {
    example: cn(compactFrame, compactExample, "max-sm:py-6"),
    hero: cn(compactFrame, compactHero, "max-sm:py-6"),
  },
  heatmap: {
    example: "flex min-h-0 w-full items-center justify-center py-6 sm:py-3",
    hero: "flex min-h-0 w-full items-center justify-center py-6 sm:py-3",
  },
  inline: {
    example: "flex w-full flex-col justify-center",
    hero: "flex w-full flex-col justify-center",
  },
  "time-series": {
    example: cn(cartesianFrame, timeSeriesChartAspectClassName),
    hero: cn(cartesianFrame, timeSeriesChartAspectClassName),
  },
  wide: {
    example: "flex w-full flex-col justify-center",
    hero: "flex w-full flex-col justify-center",
  },
} satisfies Record<
  ChartExamplePreviewLayout,
  Record<"example" | "hero", string>
>;

/** Let chart SVGs paint 3D lids, dots, and markers outside the plot box. */
export const chartExamplePreviewOverflowClassName =
  "overflow-visible [&_.relative.w-full]:overflow-visible [&_svg]:overflow-visible";

export function ChartExamplePreviewFrame({
  layout = "cartesian",
  previewRole = "example",
  children,
  className,
  ref,
}: {
  layout?: ChartExamplePreviewLayout;
  previewRole?: "hero" | "example";
  children: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}) {
  return (
    <div
      className={cn(
        frameClassNames[layout][previewRole],
        chartExamplePreviewOverflowClassName,
        className
      )}
      ref={ref}
    >
      {children}
    </div>
  );
}

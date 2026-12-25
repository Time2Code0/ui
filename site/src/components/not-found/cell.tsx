"use client";

import type { CellKind, MosaicCell } from "./layout";

import { lazy, memo, Suspense, useState } from "react";

import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { cn } from "cn";

import { Icon } from "@/registry/ui/icon";
import { Link } from "@/registry/ui/link";

import { CELLS, GAP, PHONE_STACKS, TRACK } from "./layout";

const demos: Record<
  CellKind,
  React.ComponentType<{ isPlaying: boolean; slug: string }>
> = {
  charts: lazy(() =>
    import("./demos/charts").then((mod) => ({ default: mod.ChartDemo }))
  ),
  marketing: lazy(() =>
    import("./demos/marketing").then((mod) => ({ default: mod.MarketingDemo }))
  ),
  ui: lazy(() => import("./demos/ui").then((mod) => ({ default: mod.UiDemo }))),
};

/** From `sm` cells sit at fixed spots around the center. */
export const cellClassName =
  "overflow-clip rounded-2xl border bg-background sm:absolute sm:top-(--cell-y) sm:left-(--cell-x) sm:h-(--cell-height) sm:w-(--cell-width)";

/** Below `sm` they stack up from the top and bottom edge of the message. */
const phoneCellClassName =
  "max-sm:absolute max-sm:top-(--phone-top) max-sm:bottom-(--phone-bottom) max-sm:left-(--phone-left) max-sm:h-(--phone-height) max-sm:w-(--phone-width)";

const phoneStyles = new Map<string, React.CSSProperties>();

for (const [side, stack] of Object.entries(PHONE_STACKS)) {
  let start = 0;

  for (const slugs of stack) {
    const rows = CELLS.find((cell) => cell.slug === slugs[0])?.rows ?? 1;
    const offset = `calc(100% + ${GAP}px + ${start} * var(--phone-track))`;

    for (const [index, slug] of slugs.entries()) {
      phoneStyles.set(slug, {
        "--phone-bottom": side === "above" ? offset : "auto",
        "--phone-height": `calc(${rows} * var(--phone-track) - ${GAP}px)`,
        "--phone-left": index === 0 ? "0" : `calc(50% + ${GAP / 2}px)`,
        "--phone-top": side === "below" ? offset : "auto",
        "--phone-width":
          slugs.length === 1 ? "100%" : `calc(50% - ${GAP / 2}px)`,
      } as React.CSSProperties);
    }

    start += rows;
  }
}

export function cellStyle({
  column,
  columns,
  row,
  rows,
}: Pick<MosaicCell, "column" | "columns" | "row" | "rows">) {
  return {
    "--cell-height": `${rows * TRACK.height - GAP}px`,
    "--cell-width": `${columns * TRACK.width - GAP}px`,
    "--cell-x": `${(column - 0.5) * TRACK.width + GAP / 2}px`,
    "--cell-y": `${(row - 0.5) * TRACK.height + GAP / 2}px`,
  } as React.CSSProperties;
}

/** Demos on the first screen appear from the center outwards. */
function enterDelay({ column, columns, row, rows }: MosaicCell) {
  const distance = Math.hypot(column + (columns - 1) / 2, row + (rows - 1) / 2);

  return Math.min(distance * 50, 300);
}

export const Cell = memo(
  ({
    cell,
    isCanvas,
    isPlaying,
    isVisible,
    tabIndex,
    tile,
  }: {
    cell: MosaicCell;
    isCanvas: boolean;
    isPlaying: boolean;
    isVisible: boolean;
    tabIndex: number;
    tile: number;
  }) => {
    const [isMounted, setIsMounted] = useState(isVisible);

    if (isVisible && !isMounted) {
      setIsMounted(true);
    }

    const Demo = demos[cell.kind];
    const playing = isPlaying && isVisible;
    const phoneStyle = phoneStyles.get(cell.slug);

    return (
      <li
        className={cn(
          cellClassName,
          "group/cell transition-[border-color] duration-150 [content-visibility:auto] focus-within:border-foreground/25 hover:border-foreground/25",
          "data-paused:[&_*,&_*::after,&_*::before]:![animation-play-state:paused]",
          phoneStyle ? phoneCellClassName : "max-sm:hidden"
        )}
        data-paused={playing ? undefined : ""}
        data-tile={tile}
        // Phones can't bring cut off cells into view.
        inert={!(isCanvas || isVisible)}
        style={{ ...cellStyle(cell), ...phoneStyle }}
      >
        {isMounted ? (
          <Suspense>
            <div
              className="flex size-full select-none items-center justify-center p-4 starting:opacity-0 transition-[opacity,translate] duration-500 ease-out motion-safe:starting:translate-y-3 max-sm:[@media(hover:none)]:pb-10"
              inert
              style={{ transitionDelay: `${enterDelay(cell)}ms` }}
            >
              <Demo isPlaying={playing} slug={cell.slug} />
            </div>
          </Suspense>
        ) : null}

        <Link
          className="absolute inset-0 z-10 flex items-end rounded-[inherit] p-2 outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-inset"
          draggable={false}
          href={`/docs/${cell.kind}/${cell.slug}`}
          prefetch={false}
          tabIndex={tabIndex}
        >
          <span className="inline-flex items-center gap-0.5 rounded-lg border bg-background px-1.5 py-0.5 font-medium text-xs opacity-0 transition-opacity duration-150 group-focus-within/cell:opacity-100 group-hover/cell:opacity-100 max-sm:[@media(hover:none)]:opacity-100">
            {cell.name}
            <Icon
              aria-hidden="true"
              className="size-3 text-foreground-muted"
              icon={ArrowUpRight01Icon}
            />
          </span>
        </Link>
      </li>
    );
  }
);

Cell.displayName = "Cell";

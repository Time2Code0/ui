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
  charts: lazy(
    async () =>
      await import("./demos/charts").then((mod) => ({ default: mod.ChartDemo }))
  ),
  marketing: lazy(
    async () =>
      await import("./demos/marketing").then((mod) => ({
        default: mod.MarketingDemo,
      }))
  ),
  ui: lazy(
    async () =>
      await import("./demos/ui").then((mod) => ({ default: mod.UiDemo }))
  ),
};

/** From `sm` cells sit at fixed spots around the center. */
export const cellClassName =
  "overflow-clip rounded-2xl border bg-background sm:absolute sm:top-(--cell-y) sm:left-(--cell-x) sm:h-(--cell-height) sm:w-(--cell-width)";

const phoneCellClassName =
  "max-sm:absolute max-sm:top-(--phone-top) max-sm:bottom-(--phone-bottom) max-sm:left-(--phone-left) max-sm:h-(--phone-height) max-sm:w-(--phone-width)";

interface PhoneBox {
  bottom: string;
  height: string;
  left: string;
  top: string;
  width: string;
}

const phoneBoxes = new Map<string, PhoneBox>();

for (const [side, stack] of Object.entries(PHONE_STACKS)) {
  let start = 0;

  for (const slugs of stack) {
    const rows = CELLS.find((cell) => cell.slug === slugs[0])?.rows ?? 1;
    const offset = `calc(100% + ${GAP}px + ${start} * var(--phone-track))`;

    for (const [index, slug] of slugs.entries()) {
      phoneBoxes.set(slug, {
        bottom: side === "above" ? offset : "auto",
        height: `calc(${rows} * var(--phone-track) - ${GAP}px)`,
        left: index === 0 ? "0" : `calc(50% + ${GAP / 2}px)`,
        top: side === "below" ? offset : "auto",
        width: slugs.length === 1 ? "100%" : `calc(50% - ${GAP / 2}px)`,
      });
    }

    start += rows;
  }
}

export function cellBox({
  column,
  columns,
  row,
  rows,
}: Pick<MosaicCell, "column" | "columns" | "row" | "rows">) {
  return {
    height: `${rows * TRACK.height - GAP}px`,
    width: `${columns * TRACK.width - GAP}px`,
    x: `${(column - 0.5) * TRACK.width + GAP / 2}px`,
    y: `${(row - 0.5) * TRACK.height + GAP / 2}px`,
  };
}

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
    const box = cellBox(cell);
    const phoneBox = phoneBoxes.get(cell.slug);

    const cellStyle: React.CSSProperties &
      Record<`--${string}`, string | number> = {
      "--cell-height": box.height,
      "--cell-width": box.width,
      "--cell-x": box.x,
      "--cell-y": box.y,
      "--enter-delay": `${enterDelay(cell)}ms`,
      "--phone-bottom": phoneBox?.bottom ?? "auto",
      "--phone-height": phoneBox?.height ?? "auto",
      "--phone-left": phoneBox?.left ?? "auto",
      "--phone-top": phoneBox?.top ?? "auto",
      "--phone-width": phoneBox?.width ?? "auto",
    };

    return (
      <li
        className={cn(
          cellClassName,
          "group/cell transition-colors duration-150 [content-visibility:auto] focus-within:border-foreground/25 hover:border-foreground/25",
          "data-paused:pause-animations",
          phoneBox ? phoneCellClassName : "max-sm:hidden"
        )}
        data-paused={playing ? undefined : ""}
        data-tile={tile}
        inert={!(isCanvas || isVisible)}
        style={cellStyle}
      >
        {isMounted ? (
          <Suspense>
            <div
              className="flex size-full items-center justify-center p-4 transition delay-(--enter-delay) duration-500 ease-out select-none starting:opacity-0 motion-safe:starting:translate-y-3 max-sm:[@media(hover:none)]:pb-10"
              inert
            >
              <Demo isPlaying={playing} slug={cell.slug} />
            </div>
          </Suspense>
        ) : null}

        <Link
          className="absolute inset-0 z-10 flex items-end rounded-inherit p-2 outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-inset"
          draggable={false}
          href={`/docs/${cell.kind}/${cell.slug}`}
          prefetch={false}
          tabIndex={tabIndex}
        >
          <span className="inline-flex items-center gap-0.5 rounded-lg border bg-background px-1.5 py-0.5 text-xs font-medium opacity-0 transition-opacity duration-150 group-focus-within/cell:opacity-100 group-hover/cell:opacity-100 max-sm:[@media(hover:none)]:opacity-100">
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

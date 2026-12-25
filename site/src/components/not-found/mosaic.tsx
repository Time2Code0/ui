"use client";

import type { Direction } from "./geometry";

import { startTransition, useCallback, useEffect, useState } from "react";

import { cn } from "cn";
import { MotionConfig, motion } from "motion/react";

import { useMediaQuery } from "@/registry/hooks/use-media-query";
import { buttonVariants } from "@/registry/ui/button";
import { Link } from "@/registry/ui/link";

import { Cell, cellClassName, cellStyle } from "./cell";
import { HERO_TILE, neighborOf } from "./geometry";
import { CELLS, HERO, TRACK } from "./layout";
import { useCanvas } from "./use-canvas";

const arrowKeys: Record<
  string,
  { direction: Direction; x: number; y: number }
> = {
  ArrowDown: { direction: "down", x: 0, y: TRACK.height },
  ArrowLeft: { direction: "left", x: -TRACK.width, y: 0 },
  ArrowRight: { direction: "right", x: TRACK.width, y: 0 },
  ArrowUp: { direction: "up", x: 0, y: -TRACK.height },
};

/** Demos load shortly before their cell scrolls into view. */
const VISIBLE_MARGIN = "240px";

const tileFrom = (element: Element) =>
  Number(element.closest<HTMLElement>("[data-tile]")?.dataset.tile);

const hasModifier = (
  event: Pick<KeyboardEvent, "altKey" | "ctrlKey" | "metaKey" | "shiftKey">
) => event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;

export function Mosaic() {
  const isCanvas = useMediaQuery("sm");
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  const [visibleTiles, setVisibleTiles] = useState<ReadonlySet<number>>(
    () => new Set()
  );
  const [focusedCell, setFocusedCell] = useState<number | null>(null);

  const {
    centerCell,
    handlers,
    hasMoved,
    isPanning,
    panBy,
    reveal,
    tilesRef,
    viewportRef,
    x,
    y,
    zoom,
  } = useCanvas({ enabled: isCanvas, reducedMotion });

  // On the canvas the grid is a single tab stop that arrow keys move around in.
  const tabStop = focusedCell ?? centerCell;

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        startTransition(() => {
          setVisibleTiles((current) => {
            const next = new Set(current);
            for (const entry of entries) {
              const tile = tileFrom(entry.target);
              if (entry.isIntersecting) {
                next.add(tile);
              } else {
                next.delete(tile);
              }
            }
            return next;
          });
        });
      },
      {
        root: isCanvas ? viewportRef.current : null,
        rootMargin: VISIBLE_MARGIN,
      }
    );

    for (const element of tilesRef.current) {
      observer.observe(element);
    }

    return () => observer.disconnect();
  }, [isCanvas, tilesRef, viewportRef]);

  // Arrow keys pan as long as nothing that could use them has focus.
  useEffect(() => {
    if (!isCanvas) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const arrow = arrowKeys[event.key];
      if (arrow && !hasModifier(event) && event.target === document.body) {
        event.preventDefault();
        panBy(arrow.x, arrow.y);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCanvas, panBy]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      const arrow = arrowKeys[event.key];
      const tile = tileFrom(event.target as Element);

      if (!(isCanvas && arrow) || tile === HERO_TILE || hasModifier(event)) {
        return;
      }

      event.preventDefault();
      tilesRef.current[neighborOf(tile, arrow.direction)]
        ?.querySelector("a")
        ?.focus({ preventScroll: true });
    },
    [isCanvas, tilesRef]
  );

  const handleFocus = useCallback(
    (event: React.FocusEvent) => {
      const tile = tileFrom(event.target);

      if (tile !== HERO_TILE) {
        setFocusedCell(tile);
      }
      if (isCanvas && event.target.matches(":focus-visible")) {
        reveal(tile);
      }
    },
    [isCanvas, reveal]
  );

  const handleBlur = useCallback(() => setFocusedCell(null), []);

  return (
    <>
      <motion.main
        className={cn(
          "relative bg-[color-mix(in_oklab,var(--color-background),black_4%)] dark:bg-[color-mix(in_oklab,var(--color-background),black_50%)]",
          // Only a message taller than the screen makes the page scroll, for example when zoomed in.
          "flex min-h-dvh flex-col justify-center overflow-clip px-1",
          "sm:block sm:h-dvh sm:cursor-grab sm:touch-pinch-zoom sm:select-none sm:overscroll-none sm:px-0",
          isPanning && "sm:cursor-grabbing"
        )}
        onBlur={handleBlur}
        onFocus={handleFocus}
        onKeyDown={handleKeyDown}
        ref={viewportRef}
        {...handlers}
      >
        <motion.div
          className="relative [--phone-track:114px] sm:absolute sm:top-1/2 sm:left-1/2 sm:will-change-transform [@media(hover:none)]:[--phone-track:140px]"
          style={{ x, y }}
        >
          <div style={{ "--mosaic-zoom": zoom, zoom } as React.CSSProperties}>
            <Hero />
            <ul
              aria-describedby={isCanvas ? "canvas-hint" : undefined}
              aria-label="Components"
            >
              {/* Demos skip their entrances too, such as charts drawing themselves. */}
              <MotionConfig skipAnimations={reducedMotion}>
                {CELLS.map((cell, index) => {
                  const tile = index + 1;

                  return (
                    <Cell
                      cell={cell}
                      isCanvas={isCanvas}
                      isPlaying={!reducedMotion}
                      isVisible={visibleTiles.has(tile)}
                      key={cell.slug}
                      tabIndex={isCanvas && tile !== tabStop ? -1 : 0}
                      tile={tile}
                    />
                  );
                })}
              </MotionConfig>
            </ul>
          </div>
        </motion.div>
      </motion.main>
      <p
        className={cn(
          "pointer-events-none fixed bottom-4 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full border bg-background px-3 py-1 text-foreground-muted text-sm transition-opacity duration-300 ease-out max-sm:hidden [@media(max-height:22rem)]:hidden",
          hasMoved && "opacity-0"
        )}
        id="canvas-hint"
      >
        Drag
        <span className="[@media(hover:none)]:hidden">
          , scroll or use the arrow keys
        </span>{" "}
        to look around
      </p>
    </>
  );
}

function HeroLine({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative block w-fit">
      <span
        aria-hidden="true"
        className="mask-x-from-70% absolute -inset-x-6 top-[0.3em] h-[0.53em] border-primary/40 border-y bg-primary/10"
      />
      <span className="relative">{children}</span>
    </span>
  );
}

function Hero() {
  return (
    <section
      aria-labelledby="not-found-title"
      className={cn(
        cellClassName,
        "flex min-h-[min(338px,100dvh)] flex-col items-center justify-center gap-5 p-6 text-center"
      )}
      data-tile={HERO_TILE}
      style={cellStyle(HERO)}
    >
      <h1
        className="flex flex-col items-center font-semibold text-[clamp(2.25rem,11.5vw,2.75rem)] leading-none tracking-[-0.03em] sm:text-[3.5rem]"
        id="not-found-title"
      >
        <HeroLine>404</HeroLine> <HeroLine>Page not found</HeroLine>
      </h1>
      <p className="max-w-[26rem] text-balance text-foreground-muted">
        This page doesn’t exist or has moved. Have a look around, or pick up
        somewhere familiar.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link
          className={buttonVariants({ size: "lg" })}
          draggable={false}
          href="/"
        >
          Go home
        </Link>
        <Link
          className={buttonVariants({ size: "lg", variant: "outline" })}
          draggable={false}
          href="/docs"
        >
          Browse docs
        </Link>
      </div>
    </section>
  );
}

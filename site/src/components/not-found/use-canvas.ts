"use client";

import type { AnimationPlaybackControls, PanInfo } from "motion/react";

import { useCallback, useEffect, useRef, useState } from "react";

import { animate, useMotionValue, useMotionValueEvent } from "motion/react";

import {
  closestCell,
  HERO_TILE,
  positionOf,
  TILE_COUNT,
  tileAt,
  wrapX,
  wrapY,
  zoomFor,
} from "./geometry";

const GLIDE = { bounce: 0, duration: 0.5, type: "spring" } as const;

const INERTIA = { power: 0.35, timeConstant: 350, type: "inertia" } as const;

const REST_MS = 60;

const DRAG_THRESHOLD = 4;

const WHEEL_LINE = 16;

const SETTLE_MS = 150;

const REVEAL_INSET = 16;

interface Press {
  travel: number;
  x: number;
  y: number;
}

function overshoot(center: number, size: number, min: number, max: number) {
  const start = center - size / 2;
  const end = center + size / 2;

  if (size > max - min) {
    return (min + max) / 2 - center;
  }

  if (start < min) {
    return min - start;
  }

  return end > max ? max - end : 0;
}

/**
 * Camera of the infinite canvas. `x` and `y` move the plane; tiles leaving on one side jump by a
 * whole period to come back in on the other.
 */
export function useCanvas({
  enabled,
  reducedMotion,
}: {
  enabled: boolean;
  reducedMotion: boolean;
}) {
  const viewportRef = useRef<HTMLElement>(null);
  const tilesRef = useRef<HTMLElement[]>([]);
  const offsetsRef = useRef<{ x: number; y: number }[]>([]);
  const controlsRef = useRef<AnimationPlaybackControls[]>([]);
  const targetRef = useRef<{ x: number; y: number } | null>(null);
  const pressRef = useRef<Press>({ travel: 0, x: 0, y: 0 });
  const lastPanRef = useRef(0);
  const zoomRef = useRef(1);

  const [zoom, setZoom] = useState(1);
  const [isPanning, setIsPanning] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  const [centerCell, setCenterCell] = useState(HERO_TILE + 1);

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const camera = useCallback(
    () => ({ x: x.get() / zoomRef.current, y: y.get() / zoomRef.current }),
    [x, y]
  );

  const wrapTiles = useCallback(() => {
    const { x: cameraX, y: cameraY } = camera();

    for (let tile = 0; tile < TILE_COUNT; tile += 1) {
      const offset = { x: wrapX(tile, cameraX), y: wrapY(tile, cameraY) };
      const previous = offsetsRef.current[tile];
      const element = tilesRef.current[tile];

      if (
        element &&
        (offset.x !== (previous?.x ?? 0) || offset.y !== (previous?.y ?? 0))
      ) {
        element.style.translate = `${offset.x}px ${offset.y}px`;
        offsetsRef.current[tile] = offset;
      }
    }
  }, [camera]);

  const settleTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const handleMove = useCallback(() => {
    if (!enabled) {
      return;
    }

    wrapTiles();
    clearTimeout(settleTimeoutRef.current);
    settleTimeoutRef.current = setTimeout(() => {
      setCenterCell(closestCell(camera()));
    }, SETTLE_MS);
  }, [camera, enabled, wrapTiles]);

  useMotionValueEvent(x, "change", handleMove);
  useMotionValueEvent(y, "change", handleMove);

  const stop = useCallback(() => {
    for (const controls of controlsRef.current) {
      controls.stop();
    }

    controlsRef.current = [];
    targetRef.current = null;
  }, []);

  const moveTo = useCallback(
    (target: { x: number; y: number }) => {
      stop();

      if (reducedMotion) {
        x.set(target.x);
        y.set(target.y);

        return;
      }

      targetRef.current = target;
      controlsRef.current = [
        animate(x, target.x, GLIDE),
        animate(y, target.y, GLIDE),
      ];
    },
    [reducedMotion, stop, x, y]
  );

  const panBy = useCallback(
    (dx: number, dy: number) => {
      const from = targetRef.current ?? { x: x.get(), y: y.get() };
      setHasMoved(true);
      moveTo({ x: from.x - dx, y: from.y - dy });
    },
    [moveTo, x, y]
  );

  const reveal = useCallback(
    (tile: number) => {
      const viewport = viewportRef.current;

      if (viewport === null) {
        return;
      }

      const scale = zoomRef.current;
      const from = targetRef.current ?? { x: x.get(), y: y.get() };

      const position = positionOf(tile, {
        x: from.x / scale,
        y: from.y / scale,
      });

      const halfWidth = viewport.clientWidth / 2;
      const halfHeight = viewport.clientHeight / 2;

      const dx = overshoot(
        position.x * scale,
        tileAt(tile).width * scale,
        REVEAL_INSET - halfWidth,
        halfWidth - REVEAL_INSET
      );

      const dy = overshoot(
        position.y * scale,
        tileAt(tile).height * scale,
        REVEAL_INSET - halfHeight,
        halfHeight - REVEAL_INSET
      );

      if (dx !== 0 || dy !== 0) {
        setHasMoved(true);
        moveTo({ x: from.x + dx, y: from.y + dy });
      }
    },
    [moveTo, x, y]
  );

  useEffect(() => {
    tilesRef.current = [
      ...(viewportRef.current?.querySelectorAll<HTMLElement>("[data-tile]") ??
        []),
    ];
  }, []);

  useEffect(() => {
    // WARNING: React's wheel listeners are passive, so this one is registered by hand.
    const handleWheel = (event: WheelEvent) => {
      if (event.ctrlKey) {
        return;
      }

      event.preventDefault();
      stop();
      setHasMoved(true);

      const unit =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE ? WHEEL_LINE : 1;

      x.set(x.get() - event.deltaX * unit);
      y.set(y.get() - event.deltaY * unit);
    };

    const connect = (viewport: HTMLElement) => {
      const observer = new ResizeObserver(() => {
        const next = zoomFor(viewport.clientWidth, viewport.clientHeight);

        if (next !== zoomRef.current) {
          const { x: cameraX, y: cameraY } = camera();
          stop();
          zoomRef.current = next;
          setZoom(next);
          x.jump(cameraX * next);
          y.jump(cameraY * next);
        }
      });

      observer.observe(viewport);
      viewport.addEventListener("wheel", handleWheel, { passive: false });

      return () => {
        observer.disconnect();
        viewport.removeEventListener("wheel", handleWheel);

        stop();
        clearTimeout(settleTimeoutRef.current);
        zoomRef.current = 1;
        setZoom(1);
        setIsPanning(false);
        x.jump(0);
        y.jump(0);
        offsetsRef.current = [];

        for (const element of tilesRef.current) {
          element.style.removeProperty("translate");
        }
      };
    };

    return enabled && viewportRef.current
      ? connect(viewportRef.current)
      : undefined;
  }, [camera, enabled, stop, x, y]);

  const handlers = enabled
    ? {
        onClickCapture: (event: React.MouseEvent) => {
          const press = pressRef.current;

          const travel = Math.max(
            press.travel,
            Math.hypot(event.clientX - press.x, event.clientY - press.y)
          );

          if (event.detail > 0 && travel >= DRAG_THRESHOLD) {
            event.preventDefault();
            event.stopPropagation();
          }
        },
        onPan: (_event: PointerEvent, info: PanInfo) => {
          const press = pressRef.current;
          press.travel = Math.max(
            press.travel,
            Math.hypot(info.offset.x, info.offset.y)
          );
          lastPanRef.current = performance.now();
          x.set(x.get() + info.delta.x);
          y.set(y.get() + info.delta.y);
        },
        onPanEnd: (_event: PointerEvent, info: PanInfo) => {
          setIsPanning(false);

          if (
            reducedMotion ||
            performance.now() - lastPanRef.current > REST_MS
          ) {
            return;
          }

          controlsRef.current = [
            animate(x, 0, { ...INERTIA, velocity: info.velocity.x }),
            animate(y, 0, { ...INERTIA, velocity: info.velocity.y }),
          ];
        },
        onPanStart: () => {
          const { activeElement } = document;

          if (
            activeElement instanceof HTMLElement &&
            viewportRef.current?.contains(activeElement) === true
          ) {
            activeElement.blur();
          }

          setIsPanning(true);
          setHasMoved(true);
        },
        onPointerDownCapture: (event: React.PointerEvent) => {
          stop();
          pressRef.current = {
            travel: 0,
            x: event.clientX,
            y: event.clientY,
          };
        },
      }
    : undefined;

  return {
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
  };
}

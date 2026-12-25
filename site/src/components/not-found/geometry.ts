import type { MosaicCell } from "./layout";

import { CELLS, GAP, HERO, MAX_SPAN, PERIOD, TRACK } from "./layout";

type Placement = Pick<MosaicCell, "column" | "columns" | "row" | "rows">;

export type Direction = "down" | "left" | "right" | "up";

/** The hero is the first tile, cell `i` is tile `i + 1`. */
export const HERO_TILE = 0;

const PERIOD_WIDTH = PERIOD.columns * TRACK.width;
const PERIOD_HEIGHT = PERIOD.rows * TRACK.height;

/** Center and size in pixels, relative to the center of the hero. */
function tileOf({ column, columns, row, rows }: Placement) {
  return {
    height: rows * TRACK.height - GAP,
    width: columns * TRACK.width - GAP,
    x: (column + (columns - 1) / 2) * TRACK.width,
    y: (row + (rows - 1) / 2) * TRACK.height,
  };
}

export const TILES = [HERO, ...CELLS].map(tileOf);

/** Distance to the closest repetition, in the range of half a period in either direction. */
const wrap = (distance: number, period: number) =>
  distance - Math.round(distance / period) * period;

/** Offsets that move a tile to the repetition closest to the center of the screen. */
export const wrapX = (tile: number, cameraX: number) =>
  -Math.round((TILES[tile].x + cameraX) / PERIOD_WIDTH) * PERIOD_WIDTH;
export const wrapY = (tile: number, cameraY: number) =>
  -Math.round((TILES[tile].y + cameraY) / PERIOD_HEIGHT) * PERIOD_HEIGHT;

/** Position of a tile's center on screen, relative to the center of the screen. */
export function positionOf(tile: number, camera: { x: number; y: number }) {
  return {
    x: wrap(TILES[tile].x + camera.x, PERIOD_WIDTH),
    y: wrap(TILES[tile].y + camera.y, PERIOD_HEIGHT),
  };
}

/**
 * Every tile exists once, so one repetition has to cover the viewport plus the largest cell on its
 * way out. Screens beyond that get a magnified mosaic.
 */
export function zoomFor(width: number, height: number) {
  return Math.max(
    1,
    (width + MAX_SPAN.columns * TRACK.width) / PERIOD_WIDTH,
    (height + MAX_SPAN.rows * TRACK.height) / PERIOD_HEIGHT
  );
}

/** The cell closest to the center of the screen. */
export function closestCell(camera: { x: number; y: number }) {
  let closest = HERO_TILE + 1;
  let closestDistance = Number.POSITIVE_INFINITY;

  for (let tile = HERO_TILE + 1; tile < TILES.length; tile += 1) {
    const { x, y } = positionOf(tile, camera);
    const distance = Math.hypot(x, y);

    if (distance < closestDistance) {
      closest = tile;
      closestDistance = distance;
    }
  }

  return closest;
}

/** The next cell in a direction: the closest one sharing a row (or column) with this one. */
export function neighborOf(from: number, direction: Direction) {
  const origin = TILES[from];
  const horizontal = direction === "left" || direction === "right";
  const sign = direction === "right" || direction === "down" ? 1 : -1;
  let neighbor = from;
  let lowestCost = Number.POSITIVE_INFINITY;

  for (let tile = HERO_TILE + 1; tile < TILES.length; tile += 1) {
    if (tile === from) {
      continue;
    }

    const { x, y, width, height } = TILES[tile];
    const dx = wrap(x - origin.x, PERIOD_WIDTH);
    const dy = wrap(y - origin.y, PERIOD_HEIGHT);
    const along = (horizontal ? dx : dy) * sign;
    const across = Math.abs(horizontal ? dy : dx);
    const reach = horizontal
      ? (width + origin.width) / 2
      : (height + origin.height) / 2;
    const overlap = horizontal
      ? (height + origin.height) / 2
      : (width + origin.width) / 2;
    const cost = (along - reach) * 4 + across;

    if (along >= reach && across < overlap && cost < lowestCost) {
      neighbor = tile;
      lowestCost = cost;
    }
  }

  return neighbor;
}

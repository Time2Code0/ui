import { isString } from "@/lib/type-guards";

export type DemoId =
  | "sign-up"
  | "verify"
  | "members"
  | "command"
  | "tasks"
  | "schedule"
  | "plans"
  | "checkout"
  | "usage"
  | "waitlist"
  | "changelog"
  | "proof";

export const LANE = 360;
export const GAP = 16;
export const WIDE = LANE * 2 + GAP;

export const demoSizes: Record<DemoId, { height: number; wide?: boolean }> = {
  changelog: { height: 452 },
  checkout: { height: 516 },
  command: { height: 392 },
  members: { height: 424, wide: true },
  plans: { height: 472 },
  proof: { height: 372, wide: true },
  schedule: { height: 516 },
  "sign-up": { height: 564 },
  tasks: { height: 440, wide: true },
  usage: { height: 380, wide: true },
  verify: { height: 348 },
  waitlist: { height: 356 },
};

type TileSpec = DemoId | { demo: DemoId; live: true };

interface Lane {
  align?: "end";
  stack: TileSpec[];
}

type Band =
  | {
      lanes: Lane[];
      advance?: number;
    }
  | { wide: TileSpec };

interface Column {
  bands: Band[];
  top: number;
  x: number;
}

const live = (demo: DemoId) => ({ demo, live: true }) as const;

const columns = {
  a: {
    bands: [
      {
        lanes: [{ stack: ["changelog"] }, { align: "end", stack: ["command"] }],
      },
      { wide: live("members") },
      {
        lanes: [
          { stack: ["schedule", "verify", "changelog"] },
          { stack: ["waitlist", "sign-up", "command"] },
        ],
      },
      { wide: live("proof") },
      { lanes: [{ stack: ["checkout"] }, { stack: ["waitlist"] }] },
    ],
    top: -40,
    x: 0,
  },
  b: {
    bands: [
      {
        lanes: [
          {
            stack: [
              "checkout",
              live("sign-up"),
              live("verify"),
              live("plans"),
              live("checkout"),
              live("waitlist"),
              "verify",
            ],
          },
        ],
      },
    ],
    top: -480,
    x: WIDE + GAP,
  },
  c: {
    bands: [
      {
        lanes: [
          { stack: ["plans", live("command")] },
          { stack: ["waitlist", live("schedule")] },
        ],
      },
      { wide: live("tasks") },
      {
        lanes: [
          { stack: ["schedule", "verify"] },
          { stack: ["plans", "command"] },
        ],
      },
      { wide: live("usage") },
      { lanes: [{ stack: [live("changelog")] }, { stack: ["schedule"] }] },
    ],
    top: -620,
    x: WIDE + GAP + LANE + GAP,
  },
  d: {
    bands: [
      { lanes: [{ stack: ["verify", "command"] }, { stack: ["sign-up"] }] },
      { wide: "members" },
      {
        lanes: [
          { stack: ["checkout", "verify"] },
          { stack: ["command", "plans"] },
        ],
      },
      { wide: "proof" },
    ],
    top: -380,
    x: 2 * (WIDE + GAP) + LANE + GAP,
  },
  z: {
    bands: [
      {
        lanes: [
          { stack: ["plans", "verify"] },
          { align: "end", stack: ["command", "waitlist"] },
        ],
      },
      { wide: "usage" },
      {
        lanes: [
          { stack: ["schedule", "sign-up"] },
          { stack: ["checkout", "changelog"] },
        ],
      },
    ],
    top: -260,
    x: -(WIDE + GAP),
  },
} satisfies Record<string, Column>;

export interface Tile {
  demo: DemoId;
  height: number;
  key: string;
  live: boolean;
  width: number;
  x: number;
  y: number;
}

const specDemo = (spec: TileSpec) => (isString(spec) ? spec : spec.demo);

const specLive = (spec: TileSpec) => !isString(spec);

interface LaneEnds {
  first: Tile | null;
  last: Tile | null;
}

const WORLD_TOP = -360;
const WORLD_BOTTOM = 3140;

const filler: DemoId[] = [
  "plans",
  "verify",
  "schedule",
  "waitlist",
  "checkout",
  "command",
  "changelog",
  "sign-up",
];

function layoutColumn(name: string, column: Column, order: number) {
  const tiles: Tile[] = [];
  const counts = new Map<DemoId, number>();
  let y = column.top;

  const laneCount = Math.max(
    ...column.bands.map((band) => ("wide" in band ? 2 : band.lanes.length))
  );

  const ends = Array.from<unknown, LaneEnds>({ length: laneCount }, () => ({
    first: null,
    last: null,
  }));

  const push = (
    spec: TileSpec,
    x: number,
    top: number,
    width: number,
    lanes: number[]
  ) => {
    const demo = specDemo(spec);
    const n = counts.get(demo) ?? 0;
    counts.set(demo, n + 1);

    const tile = {
      demo,
      height: demoSizes[demo].height,
      key: `${name}:${demo}:${n}`,
      live: specLive(spec),
      width,
      x,
      y: top,
    };

    tiles.push(tile);

    for (const [lane, end] of ends.entries()) {
      if (lanes.includes(lane)) {
        end.first ??= tile;
        end.last = tile;
      }
    }

    return tile;
  };

  for (const band of column.bands) {
    if ("wide" in band) {
      push(band.wide, column.x, y, WIDE, [0, 1]);
      y += demoSizes[specDemo(band.wide)].height + GAP;
      continue;
    }

    const heights = band.lanes.map(({ stack }) =>
      stack.reduce(
        (sum, spec) => sum + demoSizes[specDemo(spec)].height + GAP,
        -GAP
      )
    );

    const tallest = Math.max(...heights);

    for (const [index, { align, stack }] of band.lanes.entries()) {
      let top =
        y + (align === "end" ? tallest - (heights[index] ?? tallest) : 0);

      for (const spec of stack) {
        push(spec, column.x + index * (LANE + GAP), top, LANE, [index]);
        top += demoSizes[specDemo(spec)].height + GAP;
      }
    }

    y +=
      (band.advance === undefined
        ? tallest
        : (heights[band.advance] ?? tallest)) + GAP;
  }

  const fillLane = (lane: number, first: Tile, last: Tile) => {
    const x = column.x + lane * (LANE + GAP);
    let cursor = order * 3 + lane * 5;

    const pickFiller = (neighbour: DemoId) => {
      const candidate = filler[cursor % filler.length];
      cursor += 1;

      if (candidate && candidate !== neighbour) {
        return candidate;
      }

      const following = filler[cursor % filler.length];
      cursor += 1;

      return following ?? neighbour;
    };

    let above = first;

    while (above.y > WORLD_TOP) {
      const demo = pickFiller(above.demo);
      above = push(demo, x, above.y - GAP - demoSizes[demo].height, LANE, []);
    }

    let below = last;

    while (below.y + below.height < WORLD_BOTTOM) {
      const demo = pickFiller(below.demo);
      below = push(demo, x, below.y + below.height + GAP, LANE, []);
    }
  };

  for (const [lane, { first, last }] of ends.entries()) {
    if (first && last) {
      fillLane(lane, first, last);
    }
  }

  return tiles;
}

const laidOut = Object.entries(columns).flatMap(([name, column], index) =>
  layoutColumn(name, column, index)
);

export const liveTiles = laidOut.filter((tile) => tile.live);

const REACH_X = 720;
const REACH_Y = 640;

/** Every backdrop render is a full demo, so drop the ones the camera never reaches. */
export const tiles: Tile[] = laidOut.filter((tile) =>
  liveTiles.some((target) => {
    const dx = Math.abs(
      tile.x + tile.width / 2 - (target.x + target.width / 2)
    );

    const dy = Math.abs(
      tile.y + tile.height / 2 - (target.y + target.height / 2)
    );

    return dx < REACH_X + tile.width / 2 && dy < REACH_Y + tile.height / 2;
  })
);

const targets = new Map(
  liveTiles.map((tile) => [
    tile.demo,
    {
      height: tile.height,
      width: tile.width,
      x: tile.x + tile.width / 2,
      y: tile.y + tile.height / 2,
    },
  ])
);

/** Where the camera looks to show a live demo. */
export function targetOf(demo: DemoId) {
  const target = targets.get(demo);

  if (!target) {
    throw new Error(`The backdrop has no live "${demo}" tile`);
  }

  return target;
}

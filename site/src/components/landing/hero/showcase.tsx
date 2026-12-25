"use client";

import type { MotionValue } from "motion/react";
import type { DemoId, Tile } from "./layout";

import { Fragment, useLayoutEffect, useRef, useState } from "react";

import { cn } from "cn";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from "motion/react";

import { Tabs, TabsList, TabsPanel, TabsTab } from "@/registry/ui/tabs";

import {
  ChangelogDemo,
  CheckoutDemo,
  CommandDemo,
  MembersDemo,
  PlansDemo,
  ProofDemo,
  ScheduleDemo,
  SignUpDemo,
  TasksDemo,
  UsageDemo,
  VerifyDemo,
  WaitlistDemo,
} from "./demos";
import { liveTiles, targetOf, tiles } from "./layout";

interface Demo {
  component: React.ComponentType;
  label: string;
}

const demos: Record<DemoId, Demo> = {
  changelog: {
    component: ChangelogDemo,
    label: "Changelog",
  },
  checkout: {
    component: CheckoutDemo,
    label: "Checkout",
  },
  command: {
    component: CommandDemo,
    label: "Command",
  },
  members: {
    component: MembersDemo,
    label: "Members",
  },
  plans: {
    component: PlansDemo,
    label: "Plans",
  },
  proof: {
    component: ProofDemo,
    label: "Customers",
  },
  schedule: {
    component: ScheduleDemo,
    label: "Booking",
  },
  "sign-up": {
    component: SignUpDemo,
    label: "Sign up",
  },
  tasks: {
    component: TasksDemo,
    label: "Tasks",
  },
  usage: {
    component: UsageDemo,
    label: "Usage",
  },
  verify: {
    component: VerifyDemo,
    label: "Verify",
  },
  waitlist: {
    component: WaitlistDemo,
    label: "Waitlist",
  },
};

const groups: DemoId[][] = [
  ["sign-up", "verify", "members"],
  ["command", "tasks", "schedule"],
  ["plans", "checkout", "usage"],
  ["waitlist", "changelog", "proof"],
];

const SAFE_X = 20;

const SAFE_TOP = 56;

const SAFE_BOTTOM = 64;

const OFFSET_Y = (SAFE_TOP - SAFE_BOTTOM) / 2;

const pan = { bounce: 0, type: "spring", visualDuration: 0.9 } as const;

interface Camera {
  scale: MotionValue<number>;
  x: MotionValue<number>;
  y: MotionValue<number>;
}

function useCamera(active: DemoId, stage: React.RefObject<HTMLElement | null>) {
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(-targetOf(active).x);
  const y = useMotionValue(-targetOf(active).y + OFFSET_Y);
  const scale = useMotionValue(1);

  const [size, setSize] = useState<{ height: number; width: number } | null>(
    null
  );

  const shown = useRef<DemoId | null>(null);

  useLayoutEffect(() => {
    const node = stage.current;

    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        const { height, width } = entry.contentRect;
        setSize({ height, width });
      }
    });

    if (node) {
      observer.observe(node);
    }

    return () => {
      observer.disconnect();
    };
  }, [stage]);

  useLayoutEffect(() => {
    if (!size) {
      return;
    }

    const target = targetOf(active);

    const fit = Math.min(
      1,
      (size.width - SAFE_X * 2) / target.width,
      (size.height - SAFE_TOP - SAFE_BOTTOM) / target.height
    );

    const next = {
      scale: fit,
      x: -target.x * fit,
      y: -target.y * fit + OFFSET_Y,
    };

    if (
      shown.current === active ||
      shown.current === null ||
      reduceMotion === true
    ) {
      x.jump(next.x);
      y.jump(next.y);
      scale.jump(next.scale);
    } else {
      animate(x, next.x, pan);
      animate(y, next.y, pan);
      animate(scale, next.scale, pan);
    }

    shown.current = active;
  }, [active, size, reduceMotion, x, y, scale]);

  return { scale, x, y } satisfies Camera;
}

function TileFrame({
  children,
  className,
  glow = false,
  tile,
  ...props
}: React.ComponentProps<"div"> & { glow?: boolean; tile: Tile }) {
  const boxStyle: React.CSSProperties & Record<`--${string}`, string | number> =
    {
      "--height": `${tile.height}px`,
      "--left": `${tile.x}px`,
      "--top": `${tile.y}px`,
      "--width": `${tile.width}px`,
    };

  return (
    <div
      className={cn(
        "absolute top-(--top) left-(--left) h-(--height) w-(--width) rounded-2xl text-start shadow-float",
        className
      )}
      style={boxStyle}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute -inset-1.5 -z-10 rounded-glow [background-image:linear-gradient(135deg,var(--color-primary),transparent_38%,transparent_62%,var(--color-primary))] blur-xl transition-opacity duration-700",
          glow ? "opacity-35 dark:opacity-45" : "opacity-0"
        )}
      />
      {children}
    </div>
  );
}

function BackgroundTiles({
  active,
  camera,
}: {
  active: DemoId;
  camera: Camera;
}) {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent,black_26%,black_68%,transparent),linear-gradient(to_right,transparent,black_20%,black_80%,transparent)] mask-intersect opacity-35 [--color-background-muted:transparent] dark:opacity-30 [&_.bg-background:not([data-pressed],[data-slot=switch-thumb])]:bg-transparent"
      inert
    >
      <motion.div
        className="absolute top-1/2 left-1/2 size-0"
        style={{
          originX: 0,
          originY: 0,
          scale: camera.scale,
          x: camera.x,
          y: camera.y,
        }}
      >
        {tiles.map((tile) => {
          const Component = demos[tile.demo].component;

          return (
            <TileFrame
              className={cn(
                tile.live && "transition-opacity duration-500",
                tile.live && tile.demo === active && "opacity-0 delay-300"
              )}
              key={tile.key}
              tile={tile}
            >
              <Component />
            </TileFrame>
          );
        })}
      </motion.div>
    </div>
  );
}

function ForegroundTiles({
  active,
  camera,
}: {
  active: DemoId;
  camera: Camera;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 [mask-image:linear-gradient(to_bottom,transparent,black_2rem,black_calc(100%-2rem),transparent),linear-gradient(to_right,transparent,black_1rem,black_calc(100%-1rem),transparent)] mask-intersect">
      <motion.div
        className="absolute top-1/2 left-1/2 size-0"
        style={{
          originX: 0,
          originY: 0,
          scale: camera.scale,
          x: camera.x,
          y: camera.y,
        }}
      >
        {liveTiles.map((tile) => {
          const isActive = tile.demo === active;
          const Component = demos[tile.demo].component;

          return (
            <TileFrame
              className={cn(
                "transition-opacity duration-500 motion-reduce:duration-200",
                isActive
                  ? "pointer-events-auto delay-300 motion-reduce:delay-0"
                  : "opacity-0"
              )}
              glow={isActive}
              inert={!isActive}
              key={tile.key}
              tile={tile}
            >
              <Component />
            </TileFrame>
          );
        })}
      </motion.div>
    </div>
  );
}

export function Showcase() {
  const stage = useRef<HTMLDivElement>(null);
  const switcher = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<DemoId>("sign-up");
  const camera = useCamera(active, stage);

  useLayoutEffect(() => {
    const list: HTMLDivElement | null = switcher.current;
    const tab = list?.querySelector<HTMLElement>(`[data-demo="${active}"]`);

    if (!(list && tab) || list.scrollWidth <= list.clientWidth) {
      return;
    }

    list.scrollTo({
      behavior: "smooth",
      left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2,
    });
  }, [active]);

  return (
    <Tabs className="relative gap-0" onValueChange={setActive} value={active}>
      <TabsPanel
        aria-label={`${demos[active].label} demo`}
        className="relative isolate h-152 flex-none overflow-hidden md:h-192"
        ref={stage}
        value={active}
      >
        <BackgroundTiles active={active} camera={camera} />
        <ForegroundTiles active={active} camera={camera} />
      </TabsPanel>

      <div className="absolute inset-x-0 bottom-0 z-20 flex translate-y-1/2 justify-center px-4">
        <div className="flex max-w-full min-w-0 rounded-full border bg-background-muted/90 p-1 shadow-switcher backdrop-blur-sm">
          <TabsList
            aria-label="Demos"
            // oxlint-disable-next-line shadcn/no-restyle, shadcn/no-arbitrary-values, outtrue/layout-only-classname, outtrue/no-reach-in-selectors, outtrue/no-raw-values -- the indicator floats on a translucent pill and needs an edge of its own
            className="no-scrollbar max-w-full justify-start overflow-x-auto overscroll-x-contain *:data-[slot=tab-indicator]:shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-foreground)_8%,transparent),0_1px_2px_rgb(0_0_0/0.06)]"
            radius="full"
            ref={switcher}
            variant="ghost"
          >
            {groups.map((group, index) => (
              <Fragment key={group[0]}>
                {index > 0 ? (
                  <span
                    aria-hidden="true"
                    className="mx-1 h-4 w-px shrink-0 bg-foreground/10"
                  />
                ) : null}
                {group.map((demo) => (
                  <TabsTab
                    // oxlint-disable-next-line shadcn/no-restyle, outtrue/layout-only-classname -- sized to fit six demos on a phone
                    className="group/tab h-8 grow-0 px-3 max-sm:text-2sm"
                    data-demo={demo}
                    key={demo}
                    value={demo}
                  >
                    <span
                      aria-hidden="true"
                      className="size-1.5 shrink-0 rounded-full ring-1 ring-foreground/30 transition-colors group-data-active/tab:bg-primary group-data-active/tab:ring-primary max-sm:hidden"
                    />

                    {demos[demo].label}
                  </TabsTab>
                ))}
              </Fragment>
            ))}
          </TabsList>
        </div>
      </div>
    </Tabs>
  );
}

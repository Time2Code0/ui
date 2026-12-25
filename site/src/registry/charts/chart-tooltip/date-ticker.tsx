"use client";

import type { MotionValue } from "motion/react";
import type { RefObject } from "react";

import { memo, useLayoutEffect, useMemo, useRef } from "react";

import { motion, useReducedMotion, useSpring } from "motion/react";

const TICKER_ITEM_HEIGHT = 24;
const TICKER_SPRING = { damping: 35, stiffness: 400 };

const COMPACT_TICKER_THRESHOLD = 60;

function driveSpring(
  value: MotionValue<number>,
  target: number,
  instant: boolean
) {
  if (instant) {
    value.jump(target);
  } else {
    value.set(target);
  }
}

interface TickerSegment {
  key: string;
  startIndex: number;
  value: string;
}

function toSegments(values: readonly string[]) {
  const segments: TickerSegment[] = [];

  for (const [index, value] of values.entries()) {
    if (segments.at(-1)?.value !== value) {
      segments.push({ key: `${value}-${index}`, startIndex: index, value });
    }
  }

  return segments;
}

function segmentIndexAt(
  segments: readonly TickerSegment[],
  index: number,
  total: number
) {
  if (index < 0 || index >= total) {
    return 0;
  }

  for (let i = segments.length - 1; i >= 0; i -= 1) {
    const segment = segments[i];

    if (segment && segment.startIndex <= index) {
      return i;
    }
  }

  return 0;
}

function useActiveItemWidth(
  stackRef: RefObject<HTMLElement | null>,
  items: readonly unknown[],
  activeIndex: number,
  width: MotionValue<number>,
  reduceMotion: boolean
) {
  const widthsRef = useRef<number[]>([]);
  const activeIndexRef = useRef(activeIndex);
  // WARNING: declare this before the measure effect, layout effects run in order and it reads the ref.
  useLayoutEffect(() => {
    activeIndexRef.current = activeIndex;
  });

  useLayoutEffect(() => {
    let cancelled = false;

    const measure = (snap: boolean) => {
      const stack = stackRef.current;

      if (cancelled || !stack) {
        return;
      }

      widthsRef.current = Array.from(
        stack.querySelectorAll<HTMLElement>("[data-ticker-item]"),
        (node) => node.getBoundingClientRect().width
      ).slice(0, items.length);
      const next = widthsRef.current[activeIndexRef.current];

      if (next === undefined) {
        return;
      }

      driveSpring(width, next, snap || reduceMotion);
    };

    measure(widthsRef.current.length === 0);

    const measureWithFonts = async () => {
      await document.fonts.ready;
      measure(false);
    };

    void measureWithFonts();

    return () => {
      cancelled = true;
    };
  }, [stackRef, items, width, reduceMotion]);

  useLayoutEffect(() => {
    const target = widthsRef.current[activeIndex];

    if (target !== undefined) {
      driveSpring(width, target, reduceMotion);
    }
  }, [activeIndex, width, reduceMotion]);
}

export interface DateTickerProps {
  currentIndex: number;
  labels: string[];
  visible: boolean;
}

const DateTickerCompact = memo(
  ({ currentIndex, labels }: Omit<DateTickerProps, "visible">) => {
    const reduceMotion = useReducedMotion() === true;
    const label = labels[currentIndex] ?? labels[0] ?? "";
    const labelItems = useMemo(() => [label], [label]);
    const stackRef = useRef<HTMLDivElement>(null);
    const width = useSpring(0, TICKER_SPRING);
    useActiveItemWidth(stackRef, labelItems, 0, width, reduceMotion);

    return (
      // oxlint-disable-next-line shadcn/no-raw-colors -- the marker is inverted and stays neutral in every theme
      <div className="overflow-hidden rounded-full bg-zinc-900 px-4 py-1 text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900">
        <motion.div className="relative h-6" style={{ width }}>
          <motion.div
            className="absolute top-0 left-1/2 flex h-6 items-center"
            ref={stackRef}
            style={{ x: "-50%" }}
          >
            <span
              className="text-sm font-medium whitespace-nowrap"
              data-ticker-item
            >
              {label}
            </span>
          </motion.div>
        </motion.div>
      </div>
    );
  }
);

DateTickerCompact.displayName = "DateTickerCompact";

const DateTickerInner = memo(
  ({ currentIndex, labels }: Omit<DateTickerProps, "visible">) => {
    const reduceMotion = useReducedMotion() === true;

    const parsedLabels = useMemo(
      () =>
        labels.map((label) => {
          const parts = label.split(" ");

          return { day: parts[1] ?? "", month: parts[0] ?? "" };
        }),
      [labels]
    );

    const monthSegments = useMemo(
      () => toSegments(parsedLabels.map((label) => label.month)),
      [parsedLabels]
    );

    const daySegments = useMemo(
      () => toSegments(parsedLabels.map((label) => label.day)),
      [parsedLabels]
    );

    const currentMonthIndex = segmentIndexAt(
      monthSegments,
      currentIndex,
      parsedLabels.length
    );

    const currentDayIndex = segmentIndexAt(
      daySegments,
      currentIndex,
      parsedLabels.length
    );

    const dayY = useSpring(0, TICKER_SPRING);
    const monthY = useSpring(0, TICKER_SPRING);

    const monthStackRef = useRef<HTMLDivElement>(null);
    const dayStackRef = useRef<HTMLDivElement>(null);
    const monthWidth = useSpring(0, TICKER_SPRING);
    const dayWidth = useSpring(0, TICKER_SPRING);
    useActiveItemWidth(
      monthStackRef,
      monthSegments,
      currentMonthIndex,
      monthWidth,
      reduceMotion
    );
    useActiveItemWidth(
      dayStackRef,
      daySegments,
      currentDayIndex,
      dayWidth,
      reduceMotion
    );

    useLayoutEffect(() => {
      driveSpring(dayY, -currentDayIndex * TICKER_ITEM_HEIGHT, reduceMotion);
    }, [currentDayIndex, dayY, reduceMotion]);

    useLayoutEffect(() => {
      driveSpring(
        monthY,
        -currentMonthIndex * TICKER_ITEM_HEIGHT,
        reduceMotion
      );
    }, [currentMonthIndex, monthY, reduceMotion]);

    return (
      // oxlint-disable-next-line shadcn/no-raw-colors -- the marker is inverted and stays neutral in every theme
      <div className="overflow-hidden rounded-full bg-zinc-900 px-4 py-1 text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900">
        <div className="relative h-6 overflow-hidden">
          <div className="flex items-center justify-center gap-1">
            <motion.div
              className="relative h-6 overflow-hidden"
              style={{ width: monthWidth }}
            >
              <motion.div
                className="absolute top-0 left-1/2 flex flex-col items-center"
                ref={monthStackRef}
                style={{ x: "-50%", y: monthY }}
              >
                {monthSegments.map((segment) => (
                  <div
                    className="flex h-6 shrink-0 items-center justify-center"
                    data-ticker-item
                    key={segment.key}
                  >
                    <span className="text-sm font-medium whitespace-nowrap">
                      {segment.value}
                    </span>
                  </div>
                ))}
              </motion.div>
            </motion.div>

            <motion.div
              className="relative h-6 overflow-hidden"
              style={{ width: dayWidth }}
            >
              <motion.div
                className="absolute top-0 left-1/2 flex flex-col items-center"
                ref={dayStackRef}
                style={{ x: "-50%", y: dayY }}
              >
                {daySegments.map((segment) => (
                  <div
                    className="flex h-6 shrink-0 items-center justify-center"
                    data-ticker-item
                    key={segment.key}
                  >
                    <span className="text-sm font-medium whitespace-nowrap">
                      {segment.value}
                    </span>
                  </div>
                ))}
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    );
  }
);

DateTickerInner.displayName = "DateTickerInner";

export function DateTicker({ currentIndex, labels, visible }: DateTickerProps) {
  if (!visible || labels.length === 0) {
    return null;
  }

  if (labels.length > COMPACT_TICKER_THRESHOLD) {
    return <DateTickerCompact currentIndex={currentIndex} labels={labels} />;
  }

  return <DateTickerInner currentIndex={currentIndex} labels={labels} />;
}

DateTicker.displayName = "DateTicker";

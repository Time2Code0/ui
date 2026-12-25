"use client";

import { createContext, use, useMemo, useRef, useState } from "react";

import { cn } from "cn";
import { useMotionValueEvent, useScroll } from "motion/react";

import { Portal } from "@/registry/ui/portal";

interface StickyScrollRevealContextValue {
  activeChildIndex: number;
  reactor: HTMLDivElement | null;
}

const StickyScrollRevealContext = createContext<
  StickyScrollRevealContextValue | undefined
>(undefined);

const useStickyScrollReveal = () => {
  const context = use(StickyScrollRevealContext);

  if (!context) {
    throw new Error(
      "useStickyScrollReveal must be used within <StickyScrollRevealContext.Provder>"
    );
  }

  return context;
};

function Root({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [reactor, setReactor] = useState<HTMLDivElement | null>(null);

  const [activeItemIndex, setActiveItemIndex] = useState(0);

  const items: unknown[] = [];

  const { scrollYProgress } = useScroll({
    container: ref,
    offset: ["start start", "end start"],
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    for (const index of items.keys()) {
      const breakpoint = index / items.length;

      if (latest > breakpoint - 0.2 && latest <= breakpoint) {
        setActiveItemIndex(index);
      }
    }
  });

  const context = useMemo(
    () => ({ activeChildIndex: activeItemIndex, reactor }),
    [activeItemIndex, reactor]
  );

  return (
    <StickyScrollRevealContext.Provider value={context}>
      <div
        className={cn("relative flex justify-center gap-10 p-10", className)}
        ref={ref}
      >
        <div className="relative flex max-w-2xl items-start px-4">
          {children}
          <div className="h-40" />
        </div>

        <div ref={setReactor} />
      </div>
    </StickyScrollRevealContext.Provider>
  );
}

function Item({
  render,
}: {
  render: (isActive: boolean) => React.ReactElement;
}) {
  const index = 1;

  const { activeChildIndex } = useStickyScrollReveal();

  return <>{render(activeChildIndex === index)}</>;
}

function Trigger({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("my-20", className)}>{children}</div>;
}

function Reactor({ children }: { children: React.ReactNode }) {
  const { reactor } = useStickyScrollReveal();

  return reactor && <Portal container={reactor}>{children}</Portal>;
}

export { Item, Reactor, Root, Trigger };

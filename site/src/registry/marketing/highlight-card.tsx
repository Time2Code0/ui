"use client";

import { useEffect, useRef } from "react";

import { cn } from "cn";
import { motion, useAnimationControls, useMotionValue } from "motion/react";

import { Card, CardPanel } from "../ui/card";

interface Props {
  angle?: number;
  children: React.ReactNode;
  className?: string;
}

export function HighlightCard({ children, className, angle = 0 }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  const controls = useAnimationControls();
  const height = useMotionValue(0);
  const width = useMotionValue(0);

  useEffect(() => {
    const calcSize = () => {
      if (containerRef.current) {
        const containerWith = containerRef.current.offsetWidth;
        const containerHeight = containerRef.current.offsetHeight;

        width.set(containerWith * 2);
        height.set(Math.hypot(containerWith, containerHeight));
      }
    };

    calcSize();
    window.addEventListener("resize", calcSize);

    return () => {
      window.removeEventListener("resize", calcSize);
    };
  }, [height, width]);

  return (
    <Card
      className={cn("overflow-hidden", className)}
      render={
        <motion.div
          onHoverEnd={() => {
            void controls.start({
              backgroundPosition: "0% 0%",
              transition: { duration: 0 },
            });
          }}
          onHoverStart={() => {
            void controls.start({
              backgroundPosition: "200% 0%",
              transition: { duration: 1 },
            });
          }}
          ref={containerRef}
        />
      }
    >
      <CardPanel>
        {children}

        <motion.div
          animate={controls}
          className="pointer-events-none absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 [background-image:linear-gradient(to_right,transparent_40%,--alpha(var(--color-white)/10%)_50%,--alpha(var(--color-white)/10%)_55%,transparent_70%)] [background-size:200%_auto] opacity-25"
          style={{
            height,
            rotate: `${angle}deg`,
            width,
          }}
        />
      </CardPanel>
    </Card>
  );
}

"use client";

import type { Transition } from "motion/react";

import { cn } from "cn";
import { motion } from "motion/react";

interface Props extends React.ComponentPropsWithoutRef<"span"> {
  animate?: boolean;
  transition?: Transition;
}

const DEFAULT_TRANSITION = { duration: 0.5 };

export function TextMarker({
  children,
  className,
  animate = true,
  transition = DEFAULT_TRANSITION,
  ...props
}: Props) {
  const variants = {
    hidden: {
      scaleX: 0,
    },
    show: {
      scaleX: "100%",
    },
  };

  return (
    <span
      className={cn(
        "relative isolate border-s-2 border-s-primary ps-2 pe-2.5",
        className
      )}
      {...props}
    >
      <motion.span
        animate={animate && "show"}
        className="pointer-events-none absolute inset-0 -z-10 origin-[0%_50%] border-e-2 border-e-primary bg-primary/30"
        initial="hidden"
        transition={transition}
        variants={variants}
      />

      {children}
    </span>
  );
}

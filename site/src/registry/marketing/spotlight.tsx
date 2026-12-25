"use client";

import { cn } from "cn";
import { motion } from "motion/react";

interface Props extends React.ComponentPropsWithoutRef<typeof motion.span> {
  color?: string;
  containerClassName?: string;
  orientation?: "left" | "right";
}

export function Spotlight({
  color = "209, 205, 125",
  className,
  containerClassName,
  orientation = "left",
  ...props
}: Props) {
  const cssVars: React.CSSProperties & Record<`--${string}`, string | number> =
    {
      "--light-blub-color": color,
    };

  return (
    <div
      className={cn(
        "pointer-events-none absolute top-0 left-0 -z-10 size-full",
        containerClassName
      )}
      style={cssVars}
    >
      <motion.span
        animate={{ opacity: 1 }}
        className={cn(
          // oxlint-disable-next-line outtrue/no-raw-values, shadcn/no-arbitrary-values -- the radius of the light bulb the shadow is made for
          "absolute h-159 w-45.5 -translate-y-full overflow-hidden rounded-[38px] blur-xl",
          "shadow-spotlight",
          orientation === "left"
            ? "left-0 origin-[75%_75%] -translate-x-full rotate-[315deg]"
            : "right-0 origin-[50%_100%] translate-x-1/2 rotate-45",
          className
        )}
        initial={{ opacity: 0 }}
        transition={{ duration: 1 }}
        {...props}
      />
    </div>
  );
}

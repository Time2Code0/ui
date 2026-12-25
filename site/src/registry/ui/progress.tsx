"use client";

import type { VariantProps } from "class-variance-authority";

import { Progress as ProgressPrimitive } from "@base-ui/react/progress";
import { cva } from "class-variance-authority";
import { cn } from "cn";

export function ProgressTrack({
  className,
  ...props
}: ProgressPrimitive.Track.Props) {
  return (
    <ProgressPrimitive.Track
      className={cn(
        "block h-1.5 w-full overflow-hidden rounded-full bg-foreground/10",
        className
      )}
      data-slot="progress-track"
      {...props}
    />
  );
}

const indicatorVariants = cva("transition-all duration-500", {
  defaultVariants: {
    variant: "default",
  },
  variants: {
    variant: {
      default: "bg-foreground",
      destructive: "bg-destructive",
      success: "bg-success",
      warning: "bg-warning",
    },
  },
});

export function ProgressIndicator({
  className,
  variant,
  ...props
}: ProgressPrimitive.Indicator.Props & VariantProps<typeof indicatorVariants>) {
  return (
    <ProgressPrimitive.Indicator
      className={cn(indicatorVariants({ variant }), className)}
      data-slot="progress-indicator"
      {...props}
    />
  );
}

export function Progress({
  className,
  children,
  ...props
}: ProgressPrimitive.Root.Props) {
  const hasChildren = Boolean(children);

  return (
    <ProgressPrimitive.Root
      className={cn("flex w-full flex-col gap-2", className)}
      data-slot="progress"
      {...props}
    >
      {hasChildren ? (
        children
      ) : (
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      )}
    </ProgressPrimitive.Root>
  );
}

export function ProgressLabel({
  className,
  ...props
}: ProgressPrimitive.Label.Props) {
  return (
    <ProgressPrimitive.Label
      className={cn("text-sm font-medium", className)}
      data-slot="progress-label"
      {...props}
    />
  );
}

export function ProgressValue({
  className,
  ...props
}: ProgressPrimitive.Value.Props) {
  return (
    <ProgressPrimitive.Value
      className={cn("text-sm tabular-nums", className)}
      data-slot="progress-value"
      {...props}
    />
  );
}

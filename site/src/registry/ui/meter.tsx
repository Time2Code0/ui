"use client";

import type { VariantProps } from "class-variance-authority";

import { Meter as MeterPrimitive } from "@base-ui/react/meter";
import { cva } from "class-variance-authority";
import { cn } from "cn";

export function MeterTrack({
  className,
  ...props
}: MeterPrimitive.Track.Props) {
  return (
    <MeterPrimitive.Track
      className={cn(
        "block h-2 w-full overflow-hidden bg-foreground/10",
        className
      )}
      data-slot="meter-track"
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

export function MeterIndicator({
  className,
  variant,
  ...props
}: MeterPrimitive.Indicator.Props & VariantProps<typeof indicatorVariants>) {
  return (
    <MeterPrimitive.Indicator
      className={cn(indicatorVariants({ variant }), className)}
      data-slot="meter-indicator"
      {...props}
    />
  );
}

export function Meter({
  className,
  children,
  ...props
}: MeterPrimitive.Root.Props) {
  const hasChildren = Boolean(children);

  return (
    <MeterPrimitive.Root
      className={cn("flex w-full flex-col gap-2", className)}
      {...props}
    >
      {hasChildren ? (
        children
      ) : (
        <MeterTrack>
          <MeterIndicator />
        </MeterTrack>
      )}
    </MeterPrimitive.Root>
  );
}

export function MeterLabel({
  className,
  ...props
}: MeterPrimitive.Label.Props) {
  return (
    <MeterPrimitive.Label
      className={cn("text-sm font-medium text-foreground", className)}
      data-slot="meter-label"
      {...props}
    />
  );
}

export function MeterValue({
  className,
  ...props
}: MeterPrimitive.Value.Props) {
  return (
    <MeterPrimitive.Value
      className={cn("text-sm text-foreground tabular-nums", className)}
      data-slot="meter-value"
      {...props}
    />
  );
}

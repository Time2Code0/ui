"use client";

import type { VariantProps } from "class-variance-authority";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva } from "class-variance-authority";
import { cn } from "cn";

export const labelVariants = cva(
  cn(
    "inline-flex items-center gap-2 text-sm/4 font-medium text-foreground",
    "peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
    "after:hidden after:text-destructive after:content-['*'] aria-required:after:inline-block"
  ),
  {
    defaultVariants: {
      variant: "default",
    },
    variants: {
      variant: {
        card: "flex rounded-lg border p-3 hover:bg-accent/50 has-data-checked:border-foreground/48 has-data-checked:bg-accent/50",
        default: "",
      },
    },
  }
);

export type LabelProps = useRender.ComponentProps<"label"> &
  VariantProps<typeof labelVariants>;

export function Label({ className, render, variant, ...props }: LabelProps) {
  const defaultProps = {
    className: cn(labelVariants({ variant }), className),
    "data-slot": "label",
  };

  return useRender({
    defaultTagName: "label",
    props: mergeProps<"label">(defaultProps, props),
    render,
  });
}

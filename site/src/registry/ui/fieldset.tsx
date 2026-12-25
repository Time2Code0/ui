"use client";

import { Fieldset as FieldsetPrimitive } from "@base-ui/react/fieldset";
import { cn } from "cn";

import { Separator } from "./separator";

export function Fieldset(props: FieldsetPrimitive.Root.Props) {
  return <FieldsetPrimitive.Root data-slot="fieldset" {...props} />;
}

export function FieldsetLegend({
  className,
  variant = "legend",
  ...props
}: FieldsetPrimitive.Legend.Props & {
  variant?: "label" | "legend";
}) {
  return (
    <FieldsetPrimitive.Legend
      className={cn(
        "text-foreground",
        variant === "label" ? "text-sm font-medium" : "font-semibold",
        className
      )}
      data-slot="fieldset-legend"
      {...props}
    />
  );
}

export function FieldsetSeparator({
  children,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  children?: React.ReactNode;
}) {
  const hasContent = Boolean(children);

  return (
    <div
      className={cn("relative -my-2 h-5 text-sm", className)}
      data-content={hasContent}
      data-slot="fieldset-separator"
      {...props}
    >
      <Separator className="absolute inset-0 top-1/2" />
      {hasContent ? (
        <span
          // oxlint-disable-next-line outtrue/text-contrast -- the library's muted text color
          className="relative mx-auto block w-fit bg-background px-2 text-foreground-muted"
          data-slot="fieldset-separator-content"
        >
          {children}
        </span>
      ) : null}
    </div>
  );
}

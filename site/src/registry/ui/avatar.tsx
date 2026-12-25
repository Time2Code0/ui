import type { VariantProps } from "class-variance-authority";

import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import { cva } from "class-variance-authority";
import { cn } from "cn";

export const avatarVariants = cva(
  cn(
    "relative isolate inline-flex size-(--avatar-size,--spacing(8)) shrink-0 items-center justify-center overflow-hidden align-middle text-[calc(var(--avatar-size,--spacing(8))*0.375)]/none font-medium select-none",
    "outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground [button&,a&]:cursor-pointer"
  ),
  {
    defaultVariants: {
      radius: "full",
    },
    variants: {
      radius: {
        full: "rounded-full",
        lg: "rounded-lg",
        md: "rounded-md",
        xl: "rounded-xl",
      },
    },
  }
);

export type AvatarProps = AvatarPrimitive.Root.Props &
  VariantProps<typeof avatarVariants>;

export function Avatar({ className, radius, ...props }: AvatarProps) {
  return (
    <AvatarPrimitive.Root
      className={cn(avatarVariants({ radius }), className)}
      data-slot="avatar"
      {...props}
    />
  );
}

export function AvatarImage({
  className,
  ...props
}: AvatarPrimitive.Image.Props) {
  return (
    <AvatarPrimitive.Image
      className={cn(
        "absolute inset-0 z-10 size-full rounded-[inherit] object-cover data-error:invisible data-loading:invisible",
        className
      )}
      data-slot="avatar-image"
      {...props}
    />
  );
}

export function AvatarFallback({
  className,
  ...props
}: AvatarPrimitive.Fallback.Props) {
  return (
    <AvatarPrimitive.Fallback
      className={cn(
        "absolute inset-0 flex size-full items-center justify-center rounded-[inherit] bg-background-muted",
        className
      )}
      data-slot="avatar-fallback"
      {...props}
    />
  );
}

export interface AvatarGroupProps extends React.ComponentProps<"div"> {
  topmost?: "first" | "last";
}

export function AvatarGroup({
  className,
  style,
  topmost = "first",
  ...props
}: AvatarGroupProps) {
  return (
    <div
      className={cn(
        "flex w-fit items-center",
        "[--avatar-group-size:var(--avatar-size,--spacing(8))]",
        "[--avatar-group-gap:var(--avatar-gap,calc(var(--avatar-group-size)/16))]",
        "[--avatar-group-overlap:var(--avatar-overlap,calc(var(--avatar-group-size)*0.3))]",
        "[--avatar-group-cut-end:calc(var(--avatar-group-size)*1.5-var(--avatar-group-overlap))]",
        "[--avatar-group-cut-radius:calc(var(--avatar-group-size)/2+var(--avatar-group-gap))]",
        "[--avatar-group-cut-start:calc(var(--avatar-group-overlap)-var(--avatar-group-size)/2)]",
        "[--avatar-group-mask-position:0_0,calc(var(--avatar-group-cut-x)-var(--avatar-group-cut-radius))_50%]",
        "[--avatar-group-mask-size:100%_100%,calc(var(--avatar-group-cut-radius)*2)_calc(var(--avatar-group-cut-radius)*2)]",
        "[--avatar-group-mask:none]",
        "supports-[mask-composite:subtract]:[--avatar-group-mask:var(--avatar-group-cut-image),var(--avatar-group-cut-image)]",
        "[--avatar-group-nudge:var(--avatar-nudge,calc((var(--avatar-group-overlap)+var(--avatar-group-gap))*0.3))]",
        "*:not-first:-ms-(--avatar-group-overlap)",
        topmost === "first"
          ? "[--avatar-group-cut-x:var(--avatar-group-cut-start)] *:not-first:mask-(--avatar-group-mask) *:not-first:mask-subtract *:not-first:mask-size-(--avatar-group-mask-size) *:not-first:mask-position-(--avatar-group-mask-position) *:not-first:mask-no-repeat *:not-first:*:data-[slot=avatar-fallback]:ps-[calc(var(--avatar-group-nudge)*2)] supports-[mask-composite:subtract]:*:not-first:rounded-none rtl:[--avatar-group-cut-x:var(--avatar-group-cut-end)]"
          : "[--avatar-group-cut-x:var(--avatar-group-cut-end)] *:not-last:mask-(--avatar-group-mask) *:not-last:mask-subtract *:not-last:mask-size-(--avatar-group-mask-size) *:not-last:mask-position-(--avatar-group-mask-position) *:not-last:mask-no-repeat *:not-last:*:data-[slot=avatar-fallback]:pe-[calc(var(--avatar-group-nudge)*2)] supports-[mask-composite:subtract]:*:not-last:rounded-none rtl:[--avatar-group-cut-x:var(--avatar-group-cut-start)]",
        className
      )}
      data-slot="avatar-group"
      data-topmost={topmost}
      // SAFETY: React forwards CSS custom properties, which CSSProperties cannot express.
      style={
        {
          "--avatar-group-cut-image":
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 2 2'%3E%3Ccircle cx='1' cy='1' r='1'/%3E%3C/svg%3E\")",
          ...style,
        } as React.CSSProperties
      }
      {...props}
    />
  );
}

export function AvatarGroupCount({
  children,
  className,
  ...props
}: AvatarProps) {
  return (
    <Avatar
      className={cn("text-foreground-muted", className)}
      data-slot="avatar-group-count"
      {...props}
    >
      <AvatarFallback>{children}</AvatarFallback>
    </Avatar>
  );
}

import { cn } from "cn";

export function Kbd({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"kbd"> & {
  size?: "default" | "lg";
}) {
  return (
    <kbd
      className={cn(
        // oxlint-disable-next-line outtrue/text-contrast -- the library's muted text color
        "pointer-events-none inline-flex items-center justify-center gap-1 rounded-sm bg-background-muted font-medium text-foreground-muted select-none",
        size === "lg"
          ? "h-8 min-w-8 px-2 text-base [&_svg:not([class*='size-'])]:size-4"
          : "h-5 min-w-5 px-1 text-xs [&_svg:not([class*='size-'])]:size-3",
        className
      )}
      data-slot="kbd"
      {...props}
    />
  );
}

export function KbdGroup({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  return (
    <div
      className={cn("inline-flex items-center gap-1", className)}
      data-slot="kbd-group"
      {...props}
    />
  );
}

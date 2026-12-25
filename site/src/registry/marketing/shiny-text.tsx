import { cn } from "cn";

interface Props extends React.ComponentPropsWithoutRef<"span"> {
  duration?: number;
  onlyOnHover?: boolean;
  shimmerWidth?: number;
}

export function ShinyText({
  children,
  className,
  shimmerWidth = 100,
  duration = 5,
  onlyOnHover = false,
  ...props
}: Props) {
  const cssVars: React.CSSProperties & Record<`--${string}`, string | number> =
    {
      "--duration": `${duration}s`,
      "--shimmer-width": `${shimmerWidth}px`,
      "--transition-property": "background-position",
    };

  return (
    <span
      className={cn(
        "bg-linear-to-r from-transparent via-foreground to-transparent [background-size:var(--shimmer-width)_100%] bg-clip-text [background-position:0_0] bg-no-repeat text-foreground/50",
        onlyOnHover
          ? "[background-position:calc(-100%_-_var(--shimmer-width))_0] hover:[background-position:calc(100%_+_var(--shimmer-width))_0] hover:transition-(--transition-property) hover:duration-(--duration)"
          : "animate-shiny-text",
        className
      )}
      style={cssVars}
      {...props}
    >
      {children}
    </span>
  );
}

import { cn } from "cn";

interface Props extends React.ComponentPropsWithoutRef<"span"> {
  strokeWidth?: number;
}

export function OutlinedText({
  className,
  strokeWidth = 1,
  style,
  ...props
}: Props) {
  const strokeStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--stroke-width": `${strokeWidth}px`,
    ...style,
  };

  return (
    <span
      className={cn(
        "text-transparent [-webkit-text-stroke:var(--stroke-width)_var(--color-foreground)]",
        className
      )}
      style={strokeStyle}
      {...props}
    />
  );
}

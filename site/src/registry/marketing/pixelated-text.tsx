import { cn } from "cn";

interface Props extends React.ComponentPropsWithoutRef<"span"> {
  pixelSize?: number;
}

export function PixelatedText({ pixelSize = 5, className, ...props }: Props) {
  const cssVars: React.CSSProperties & Record<`--${string}`, string | number> =
    {
      "--pixel-size": `${pixelSize}px ${pixelSize}px`,
    };

  return (
    <span
      className={cn(
        "[background-image:radial-gradient(circle_at_.4px_.2px,var(--color-foreground)_1px,transparent_0)] [background-size:var(--pixel-size)] bg-clip-text text-transparent",
        className
      )}
      style={cssVars}
      {...props}
    />
  );
}

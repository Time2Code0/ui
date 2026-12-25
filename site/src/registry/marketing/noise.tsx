import { useId } from "react";

import { cn } from "cn";

interface Props extends React.HTMLProps<SVGSVGElement> {
  animate?: boolean;
  blendMode?: "soft-light" | "overlay";
  grainSize?: number;
  invert?: boolean;
  opacity?: number;
}

export function Noise({
  invert = false,
  blendMode = "soft-light",
  opacity = 1,
  grainSize = 1.2,
  animate = false,
  className,
  style,
  ...props
}: Props) {
  const filterId = useId();

  const noiseStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--noise-opacity": opacity,
    ...style,
  };

  return (
    <svg
      className={cn(
        "pointer-events-none absolute inset-0 rounded-inherit opacity-(--noise-opacity)",
        blendMode === "overlay" ? "mix-blend-overlay" : "mix-blend-soft-light",
        invert && "invert",
        className
      )}
      height="100%"
      style={noiseStyle}
      width="100%"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <title>noise filter</title>
      <filter id={filterId}>
        <feTurbulence
          baseFrequency={1 / grainSize}
          numOctaves={3}
          seed={0}
          stitchTiles="stitch"
          type="fractalNoise"
        >
          {animate ? (
            <animate
              attributeName="seed"
              dur="1.5s"
              from="0"
              repeatCount="indefinite"
              to="100"
            />
          ) : null}
        </feTurbulence>
        <feColorMatrix
          type="matrix"
          values="1 0 0 0 0
                    1 0 0 0 0
                    1 0 0 0 0
                    0 0 0 1 0"
        />
        <feComponentTransfer>
          <feFuncR tableValues="0 1" type="table" />
          <feFuncG tableValues="0 1" type="table" />
          <feFuncB tableValues="0 1" type="table" />
        </feComponentTransfer>
      </filter>
      <rect filter={`url(#${filterId})`} height="100%" width="100%" />
    </svg>
  );
}

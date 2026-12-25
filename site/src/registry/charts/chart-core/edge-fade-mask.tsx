function clampFadeLength(length: number) {
  return Math.min(45, Math.max(0, length));
}

/**
 * `<mask>` that fades a plot-sized area out towards two opposite edges, with
 * its `<linearGradient>` as `${id}-gradient`. Render it inside `<defs>`.
 */
export function EdgeFadeMask({
  axis,
  height,
  id,
  length = 10,
  width,
}: {
  /** `"x"` fades the left and right edges, `"y"` the top and bottom ones. */
  axis: "x" | "y";
  height: number;
  id: string;
  /** Fade zone per edge as % of the area. @default 10 */
  length?: number;
  width: number;
}) {
  const isHorizontal = axis === "x";
  const edge = clampFadeLength(length);

  return (
    <>
      <linearGradient
        id={`${id}-gradient`}
        x1="0%"
        x2={isHorizontal ? "100%" : "0%"}
        y1="0%"
        y2={isHorizontal ? "0%" : "100%"}
      >
        <stop offset="0%" stopColor="var(--color-white)" stopOpacity={0} />
        <stop
          offset={`${edge}%`}
          stopColor="var(--color-white)"
          stopOpacity={1}
        />
        <stop
          offset={`${100 - edge}%`}
          stopColor="var(--color-white)"
          stopOpacity={1}
        />
        <stop offset="100%" stopColor="var(--color-white)" stopOpacity={0} />
      </linearGradient>
      <mask id={id}>
        <rect
          fill={`url(#${id}-gradient)`}
          height={height}
          width={width}
          x={0}
          y={0}
        />
      </mask>
    </>
  );
}

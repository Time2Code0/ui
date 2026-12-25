"use client";

import { PatternCircles, PatternLines } from "./visx-pattern";

export const PATTERN_PRESET_IDS = [
  "none",
  "diagonal",
  "horizontal",
  "vertical",
  "cross",
  "dots",
  "circles",
  "accent",
] as const;

export type PatternPresetId = (typeof PATTERN_PRESET_IDS)[number];

export interface PatternPresetOptions {
  color?: string;
  /** Alternate tile fill for circle patterns @default false */
  complement?: boolean;
  /** Dot grid only — when false, render hollow dots (stroke only). @default true */
  dotFill?: boolean;
  /** Solid fill inside circles */
  fill?: string;
  /**
   * Dot or circle radius for `dots` / `circles`. Defaults to the preset value.
   */
  radius?: number;
  /** Tile scale multiplier @default 1 */
  scale?: number;
  /**
   * Line stroke width for line-based patterns. Defaults to the preset value.
   */
  strokeWidth?: number;
  /** Background color inside each pattern tile */
  tileBackground?: string;
}

/** Presets rendered with @visx/pattern `PatternCircles`. */
export function isCirclePattern(preset: PatternPresetId) {
  return preset === "circles" || preset === "dots";
}

export function patternPresetTileSize(preset: PatternPresetId, scale = 1) {
  let base = { height: 6, strokeWidth: 1, width: 6 };

  if (preset === "dots") {
    base = { height: 10, strokeWidth: 0, width: 10 };
  } else if (preset === "cross") {
    base = { height: 8, strokeWidth: 1, width: 8 };
  } else if (preset === "circles") {
    base = { height: 6, strokeWidth: 1, width: 6 };
  }

  return {
    height: base.height * scale,
    strokeWidth: base.strokeWidth * scale,
    width: base.width * scale,
  };
}

function renderPatternCircles(
  preset: "dots" | "circles",
  _id: string,
  color: string,
  common: {
    id: string;
    height: number;
    width: number;
    strokeWidth: number;
    background?: string;
  },
  options: PatternPresetOptions,
  scale: number
) {
  const isDotGrid = preset === "dots";

  const radius =
    options.radius ?? (isDotGrid ? Math.max(0.5, 1.5 * scale) : 2 * scale);

  const dotFillEnabled = options.dotFill !== false;

  if (isDotGrid) {
    const dotFill = dotFillEnabled ? (options.fill ?? color) : undefined;

    return (
      <PatternCircles
        {...common}
        complement={options.complement}
        fill={dotFill}
        radius={radius}
        stroke={
          dotFillEnabled && options.fill !== undefined && options.fill !== ""
            ? undefined
            : color
        }
        strokeWidth={
          dotFillEnabled && (options.fill === undefined || options.fill === "")
            ? (options.strokeWidth ?? 0)
            : (options.strokeWidth ?? 1)
        }
      />
    );
  }

  return (
    <PatternCircles
      {...common}
      complement={options.complement}
      fill={options.fill ?? undefined}
      radius={radius}
      stroke={color}
      strokeWidth={options.strokeWidth ?? common.strokeWidth}
    />
  );
}

/** Renders a @visx/pattern definition node for the given preset. */
export function renderPatternPreset(
  preset: PatternPresetId,
  id: string,
  options: PatternPresetOptions = {}
) {
  if (preset === "none") {
    return null;
  }

  const color = options.color ?? "var(--color-chart-1)";
  const scale = options.scale ?? 1;
  const tile = patternPresetTileSize(preset, scale);

  const common = {
    height: tile.height,
    id,
    strokeWidth: tile.strokeWidth,
    width: tile.width,
    background:
      options.tileBackground === "" ? undefined : options.tileBackground,
  };

  if (preset === "dots" || preset === "circles") {
    return renderPatternCircles(preset, id, color, common, options, scale);
  }

  const strokeWidth = options.strokeWidth ?? tile.strokeWidth;

  switch (preset) {
    case "diagonal": {
      return (
        <PatternLines
          {...common}
          orientation={["diagonal"]}
          stroke={color}
          strokeWidth={strokeWidth}
        />
      );
    }

    case "horizontal": {
      return (
        <PatternLines
          {...common}
          orientation={["horizontal"]}
          stroke={color}
          strokeWidth={strokeWidth}
        />
      );
    }

    case "vertical": {
      return (
        <PatternLines
          {...common}
          orientation={["vertical"]}
          stroke={color}
          strokeWidth={strokeWidth}
        />
      );
    }

    case "cross": {
      return (
        <PatternLines
          {...common}
          orientation={["diagonal", "diagonalRightToLeft"]}
          stroke={color}
          strokeWidth={strokeWidth}
        />
      );
    }

    case "accent": {
      return (
        <PatternLines
          {...common}
          orientation={["diagonal"]}
          stroke="#e879f9"
          strokeWidth={strokeWidth}
        />
      );
    }

    default: {
      return null;
    }
  }
}

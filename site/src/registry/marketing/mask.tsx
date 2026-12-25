"use client";

import type { MotionStyle, MotionValue } from "motion/react";

import { cn } from "cn";
import { motion } from "motion/react";

const BASE_ROTATIONS = {
  "to-bottom": 180,
  "to-left": 270,
  "to-right": 90,
  "to-top": 0,
} as const;

type Direction = keyof typeof BASE_ROTATIONS;

interface LinearMaskParams {
  direction?: Direction;
  opacities?: number[];
  positions?: (number | string)[];
  rotate?: number;
}

interface CustomLinearMaskParams {
  direction?: Direction;
  opacityFn: (position: number) => number;
  rotate?: number;
  stops?: number;
}

interface CircleMaskParams {
  opacities?: number[];
  positions?: number[];
}

interface EllipseMaskParams {
  opacities?: number[];
  positions?: number[];
}

function isNumber(value: unknown): value is number {
  return typeof value === "number";
}

const inferPositions = (length: number) => {
  if (length < 2) {
    throw new Error("Length must be at least 2");
  }

  const positions: number[] = [];

  for (let i = 0; i < length; i += 1) {
    positions.push(i / (length - 1));
  }

  return positions;
};

const masks = {
  circle: ({ opacities = [1, 0], positions }: CircleMaskParams) => {
    const stopPositions =
      positions?.length === opacities.length
        ? positions
        : inferPositions(opacities.length);

    const stops = stopPositions.map(
      (p, i) => `rgba(255, 255, 255, ${opacities[i]}) ${p * 100}%`
    );

    return `radial-gradient(closest-side circle, ${stops.join(", ")})`;
  },
  customLinear: ({
    opacityFn,
    stops = 10,
    direction = "to-right",
    rotate = 0,
  }: CustomLinearMaskParams) => {
    const baseRotation = BASE_ROTATIONS[direction];
    const positions = Array.from({ length: stops }, (_, i) => i / (stops - 1));
    const opacities = positions.map(opacityFn);

    const gradientStops = positions.map(
      (pos, index) => `rgba(255, 255, 255, ${opacities[index]}) ${pos * 100}%`
    );

    return `linear-gradient(${baseRotation + rotate}deg, ${gradientStops.join(", ")})`;
  },
  ellipse: ({ opacities = [1, 0], positions }: EllipseMaskParams) => {
    const stopPositions =
      positions?.length === opacities.length
        ? positions
        : inferPositions(opacities.length);

    const stops = stopPositions.map(
      (p, i) => `rgba(255, 255, 255, ${opacities[i]}) ${p * 100}%`
    );

    return `radial-gradient(closest-side, ${stops.join(", ")})`;
  },
  linear: ({
    direction = "to-right",
    opacities = [1, 0],
    positions,
    rotate = 0,
  }: LinearMaskParams) => {
    const baseRotation = BASE_ROTATIONS[direction];

    const stopPositions =
      positions?.length === opacities.length
        ? positions
        : inferPositions(opacities.length);

    const stops = stopPositions.map(
      (p, i) =>
        `rgba(255, 255, 255, ${opacities[i]}) ${
          isNumber(p) ? `${p * 100}%` : p
        }`
    );

    return `linear-gradient(${baseRotation + rotate}deg, ${stops.join(", ")})`;
  },
};

interface MaskProps extends React.ComponentPropsWithRef<typeof motion.div> {
  image: string | MotionValue<string>;
  size?: string | MotionValue<string>;
}

function Mask({ image, size, className, style, ...props }: MaskProps) {
  const maskStyle: MotionStyle &
    Record<`--${string}`, string | MotionValue<string>> = {
    "--mask-image": image,
    "--mask-size": size ?? "auto",
    ...style,
  };

  return (
    <motion.div
      className={cn("mask-(--mask-image) mask-size-(--mask-size)", className)}
      style={maskStyle}
      {...props}
    />
  );
}

export type { Direction };

export { Mask, masks };

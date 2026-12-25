"use client";

import { memo, useEffect } from "react";

import { motion, useSpring, useTransform } from "motion/react";

import { arcPath } from "../chart-utils/arc-path";
import { useEnterComplete } from "../chart-utils/use-enter-complete";
import { useMountProgress } from "../chart-utils/use-mount-progress";
import { usePieHover, usePieStable } from "./pie-context";

function getSliceOffset(
  startAngle: number,
  endAngle: number,
  distance: number
) {
  const midAngle = (startAngle + endAngle) / 2;

  return {
    x: Math.sin(midAngle) * distance,
    y: -Math.cos(midAngle) * distance,
  };
}

// WARNING: keep `initial={false}` on every `motion.path`; Motion can't read `d` or `opacity` back from SVG and would animate from `undefined`.

/** Hover effect types */
export type PieSliceHoverEffect = "translate" | "grow" | "none";

export interface PieSliceProps {
  /** Animate the slice on mount. @default true */
  animate?: boolean;
  /** Additional CSS class */
  className?: string;
  /** Optional color override - falls back to data color or palette */
  color?: string;
  /** Optional fill override for patterns/gradients (e.g., "url(#patternId)") */
  fill?: string;
  /**
   * Hover effect type.
   * - "translate": Slice moves outward along its radial axis
   * - "grow": Slice extends its outer radius (gets longer)
   * - "none": No hover animation
   * @default "translate"
   */
  hoverEffect?: PieSliceHoverEffect;
  /**
   * Distance in pixels for the hover effect (translate distance or grow amount). Defaults to the `PieChart` `hoverOffset`.
   */
  hoverOffset?: number;
  /** Index of the slice in the data array */
  index: number;
  /** Show glow effect on hover. @default true */
  showGlow?: boolean;
}

interface AnimatedSliceTranslateProps {
  animationKey: number;
  color: string;
  cornerRadius: number;
  endAngle: number;
  fill: string;
  hoverOffset: number;
  index: number;
  innerRadius: number;
  isFaded: boolean;
  isHovered: boolean;
  outerRadius: number;
  padAngle: number;
  showGlow: boolean;
  startAngle: number;
}

function AnimatedSliceTranslate({
  index,
  innerRadius,
  outerRadius,
  startAngle,
  endAngle,
  cornerRadius,
  padAngle,
  fill,
  color,
  isHovered,
  isFaded,
  animationKey,
  showGlow,
  hoverOffset,
}: AnimatedSliceTranslateProps) {
  const {
    enterTransition,
    enterStaggerScale,
    animationKey: pieAnimationKey,
  } = usePieStable();

  const animationDelay = (0.1 + index * 0.08) * enterStaggerScale;

  const mountProgress = useMountProgress(
    enterTransition,
    animationDelay,
    pieAnimationKey
  );

  const enterComplete = useEnterComplete(mountProgress);

  const animatedPath = useTransform(mountProgress, (mount) => {
    const currentEndAngle = startAngle + (endAngle - startAngle) * mount;

    if (currentEndAngle <= startAngle + 0.01) {
      return "";
    }

    return arcPath(
      innerRadius,
      outerRadius,
      startAngle,
      currentEndAngle,
      cornerRadius,
      padAngle
    );
  });

  const offset = getSliceOffset(startAngle, endAngle, hoverOffset);
  const glowColor = color;

  const hitboxPath = arcPath(
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    cornerRadius,
    padAngle
  );

  if (enterComplete) {
    const shouldTranslate = isHovered;

    return (
      <motion.path
        animate={{
          opacity: isFaded ? 0.4 : 1,
          x: shouldTranslate ? offset.x : 0,
          y: shouldTranslate ? offset.y : 0,
        }}
        d={hitboxPath}
        fill={fill}
        initial={false}
        pointerEvents="none"
        style={{
          filter:
            showGlow && isHovered
              ? `drop-shadow(0 0 12px ${glowColor})`
              : "none",
        }}
        transition={{
          opacity: { duration: 0.15 },
          x: { damping: 25, stiffness: 400, type: "spring" },
          y: { damping: 25, stiffness: 400, type: "spring" },
        }}
      />
    );
  }

  return (
    <motion.path
      animate={{
        opacity: isFaded ? 0.4 : 1,
        x: isHovered ? offset.x : 0,
        y: isHovered ? offset.y : 0,
      }}
      d={animatedPath}
      fill={fill}
      initial={false}
      key={`slice-${animationKey}-${index}`}
      pointerEvents="none"
      style={{
        filter:
          showGlow && isHovered ? `drop-shadow(0 0 12px ${glowColor})` : "none",
      }}
      transition={{
        opacity: { duration: 0.15 },
        x: { damping: 25, stiffness: 400, type: "spring" },
        y: { damping: 25, stiffness: 400, type: "spring" },
      }}
    />
  );
}

interface AnimatedSliceGrowProps {
  animationKey: number;
  color: string;
  cornerRadius: number;
  endAngle: number;
  fill: string;
  hoverOffset: number;
  index: number;
  innerRadius: number;
  isFaded: boolean;
  isHovered: boolean;
  outerRadius: number;
  padAngle: number;
  showGlow: boolean;
  startAngle: number;
}

function AnimatedSliceGrow({
  index,
  innerRadius,
  outerRadius,
  startAngle,
  endAngle,
  cornerRadius,
  padAngle,
  fill,
  color,
  isHovered,
  isFaded,
  animationKey,
  showGlow,
  hoverOffset,
}: AnimatedSliceGrowProps) {
  const {
    enterTransition,
    enterStaggerScale,
    animationKey: pieAnimationKey,
  } = usePieStable();

  const animationDelay = (0.1 + index * 0.08) * enterStaggerScale;

  const mountProgress = useMountProgress(
    enterTransition,
    animationDelay,
    pieAnimationKey
  );

  const enterComplete = useEnterComplete(mountProgress);

  const growSpring = useSpring(outerRadius, {
    damping: 25,
    stiffness: 400,
  });

  useEffect(() => {
    growSpring.set(isHovered ? outerRadius + hoverOffset : outerRadius);
  }, [isHovered, hoverOffset, outerRadius, growSpring]);

  const animatedPath = useTransform<number, string>(
    [mountProgress, growSpring],
    ([mount = 0, currentOuterRadius = 0]) => {
      const currentEndAngle = startAngle + (endAngle - startAngle) * mount;

      if (currentEndAngle <= startAngle + 0.01) {
        return "";
      }

      return arcPath(
        innerRadius,
        currentOuterRadius,
        startAngle,
        currentEndAngle,
        cornerRadius,
        padAngle
      );
    }
  );

  const glowColor = color;
  const grownOuterRadius = isHovered ? outerRadius + hoverOffset : outerRadius;

  const grownPath = arcPath(
    innerRadius,
    grownOuterRadius,
    startAngle,
    endAngle,
    cornerRadius,
    padAngle
  );

  if (enterComplete) {
    return (
      <motion.path
        animate={{
          d: grownPath,
          opacity: isFaded ? 0.4 : 1,
        }}
        d={grownPath}
        fill={fill}
        initial={false}
        pointerEvents="none"
        style={{
          filter:
            showGlow && isHovered
              ? `drop-shadow(0 0 12px ${glowColor})`
              : "none",
        }}
        transition={{
          d: { damping: 25, stiffness: 400, type: "spring" },
          opacity: { duration: 0.15 },
        }}
      />
    );
  }

  return (
    <motion.path
      animate={{
        opacity: isFaded ? 0.4 : 1,
      }}
      d={animatedPath}
      fill={fill}
      initial={false}
      key={`slice-${animationKey}-${index}`}
      pointerEvents="none"
      style={{
        filter:
          showGlow && isHovered ? `drop-shadow(0 0 12px ${glowColor})` : "none",
      }}
      transition={{
        opacity: { duration: 0.15 },
      }}
    />
  );
}

export const PieSlice = memo(
  ({
    index,
    color: colorProp,
    fill: fillProp,
    animate = true,
    showGlow = true,
    hoverEffect = "translate",
    hoverOffset: hoverOffsetProp,
  }: PieSliceProps) => {
    const {
      arcs,
      innerRadius,
      outerRadius,
      cornerRadius,
      hoverOffset: contextHoverOffset,
      animationKey,
      geometryScrubbing,
      scrubSlicePaths,
      getColor,
      getFill,
    } = usePieStable();

    const { hoveredIndex, setHoveredIndex } = usePieHover();

    const hoverOffset = hoverOffsetProp ?? contextHoverOffset;

    const arcData = arcs[index];

    if (!arcData) {
      return null;
    }

    const color = colorProp ?? getColor(index);
    const fill = fillProp ?? getFill(index);

    if (geometryScrubbing) {
      const scrubPath = scrubSlicePaths?.[index];

      if (scrubPath === undefined || scrubPath === "") {
        return null;
      }

      return <path d={scrubPath} fill={fill} pointerEvents="none" />;
    }

    const isHovered = hoveredIndex === index;
    const isFaded = hoveredIndex !== null && hoveredIndex !== index;

    const offset = getSliceOffset(
      arcData.startAngle,
      arcData.endAngle,
      hoverOffset
    );

    const hitboxPath = arcPath(
      innerRadius,
      outerRadius,
      arcData.startAngle,
      arcData.endAngle,
      cornerRadius,
      arcData.padAngle
    );

    const grownOuterRadius = isHovered
      ? outerRadius + hoverOffset
      : outerRadius;

    const grownPath = arcPath(
      innerRadius,
      grownOuterRadius,
      arcData.startAngle,
      arcData.endAngle,
      cornerRadius,
      arcData.padAngle
    );

    const renderAnimatedSlice = () => {
      if (hoverEffect === "grow") {
        return (
          <AnimatedSliceGrow
            animationKey={animationKey}
            color={color}
            cornerRadius={cornerRadius}
            endAngle={arcData.endAngle}
            fill={fill}
            hoverOffset={hoverOffset}
            index={index}
            innerRadius={innerRadius}
            isFaded={isFaded}
            isHovered={isHovered}
            outerRadius={outerRadius}
            padAngle={arcData.padAngle}
            showGlow={showGlow}
            startAngle={arcData.startAngle}
          />
        );
      }

      return (
        <AnimatedSliceTranslate
          animationKey={animationKey}
          color={color}
          cornerRadius={cornerRadius}
          endAngle={arcData.endAngle}
          fill={fill}
          hoverOffset={hoverEffect === "none" ? 0 : hoverOffset}
          index={index}
          innerRadius={innerRadius}
          isFaded={isFaded}
          isHovered={isHovered}
          outerRadius={outerRadius}
          padAngle={arcData.padAngle}
          showGlow={showGlow}
          startAngle={arcData.startAngle}
        />
      );
    };

    const renderStaticSlice = () => {
      if (hoverEffect === "grow") {
        return (
          <motion.path
            animate={{
              d: grownPath,
              opacity: isFaded ? 0.4 : 1,
            }}
            d={hitboxPath}
            fill={fill}
            initial={false}
            pointerEvents="none"
            style={{
              filter:
                showGlow && isHovered
                  ? `drop-shadow(0 0 12px ${color})`
                  : "none",
            }}
            transition={{
              d: { damping: 25, stiffness: 400, type: "spring" },
              opacity: { duration: 0.15 },
            }}
          />
        );
      }

      const shouldTranslate = hoverEffect !== "none" && isHovered;
      const translateX = shouldTranslate ? offset.x : 0;
      const translateY = shouldTranslate ? offset.y : 0;

      return (
        <motion.path
          animate={{
            opacity: isFaded ? 0.4 : 1,
            x: translateX,
            y: translateY,
          }}
          d={hitboxPath}
          fill={fill}
          initial={false}
          pointerEvents="none"
          style={{
            filter:
              showGlow && isHovered ? `drop-shadow(0 0 12px ${color})` : "none",
          }}
          transition={{
            opacity: { duration: 0.15 },
            x: { damping: 25, stiffness: 400, type: "spring" },
            y: { damping: 25, stiffness: 400, type: "spring" },
          }}
        />
      );
    };

    return (
      <g className="cursor-pointer">
        <path
          d={hitboxPath}
          fill="transparent"
          onMouseEnter={() => {
            setHoveredIndex(index);
          }}
          onMouseLeave={() => {
            setHoveredIndex(null);
          }}
        />

        {animate ? renderAnimatedSlice() : renderStaticSlice()}
      </g>
    );
  }
);

PieSlice.displayName = "PieSlice";

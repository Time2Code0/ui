"use client";

import type * as React from "react";

import { useState } from "react";
import { createPortal } from "react-dom";

import { cn } from "cn";
import { AnimatePresence, motion } from "motion/react";

import {
  chartCssVars,
  useChartPortalContainer,
} from "../chart-core/chart-context";

const FAN_RADIUS = 50;

const FAN_ANGLE = 160;

export interface ChartMarker {
  /** Optional color override for the marker circle */
  color?: string;
  /** Optional custom content for tooltip (overrides title/description) */
  content?: React.ReactNode;
  /** Date for this marker (will be matched to nearest data point) */
  date: Date;
  /** Optional description */
  description?: string;
  /** URL to navigate to when clicked */
  href?: string;
  /** Icon to display in the marker circle */
  icon: React.ReactNode;
  /** Click handler */
  onClick?: () => void;
  /** Open href in new tab. @default false */
  target?: "_blank" | "_self";
  /** Title shown in tooltip */
  title: string;
}

/** Whether clicking a marker does something, either a link or a handler. */
export function hasMarkerAction({
  href,
  onClick,
}: Pick<ChartMarker, "href" | "onClick">) {
  return onClick !== undefined || (href !== undefined && href !== "");
}

export interface MarkerGroupProps {
  /** Whether the marker should animate in */
  animate?: boolean;
  /** Delay before entrance animation starts */
  animationDelay?: number;
  /**
   * Override the marker circle's stroke color. Falls back to
   * `chartCssVars.markerBorder` when not set.
   */
  borderColor?: string;
  /**
   * Marker circle stroke width in px.
   * @default 1.5
   */
  borderWidth?: number;
  /** Reference to chart container for portal positioning */
  containerRef?: React.RefObject<HTMLDivElement | null>;
  /**
   * Force the marker fan to open even when the user isn't hovering this
   * group directly. Used by parent layers (e.g. a clustered marker layer)
   * to fan out a cluster when the chart's main crosshair lands on one of
   * the cluster's buckets.
   */
  forceOpen?: boolean;
  /**
   * Make the icon `foreignObject` fill the entire circle (no 4px inset)
   * so favicon-style icons sit edge-to-edge with the marker border.
   */
  iconFill?: boolean;
  /** Whether this marker group is currently hovered (via chart hover) */
  isActive?: boolean;
  /**
   * Fade this marker group when another cluster has focus. Used by
   * parent layers to spotlight the active cluster.
   */
  isMuted?: boolean;
  /** Height of the vertical guide line below the marker */
  lineHeight?: number;
  /** Margin left offset from chart container */
  marginLeft?: number;
  /** Margin top offset from chart container */
  marginTop?: number;
  /** Markers at this position */
  markers: ChartMarker[];
  /**
   * Cap the number of markers rendered in the fan-out arc. The count
   * badge still reflects the full cluster size. Without this, large
   * clusters (e.g. 20+ spikes) collapse the fan angular spacing to
   * essentially zero and the markers stack on top of each other.
   */
  maxFanned?: number;
  /** Callback when marker group is hovered */
  onHover?: (markers: ChartMarker[] | null) => void;
  /** Whether to show the vertical guide line. @default true */
  showLine?: boolean;
  /** Size of each marker circle */
  size?: number;
  /** X position in pixels */
  x: number;
  /** Y position (top of chart area) */
  y: number;
}

const markerEntranceVariants = {
  fanned: {
    filter: "blur(2px)",
    opacity: 0,
    scale: 0.6,
  },
  hidden: {
    filter: "blur(2px)",
    opacity: 0,
    scale: 0.85,
  },
  muted: {
    filter: "blur(0px)",
    opacity: 0.4,
    scale: 1,
  },
  visible: {
    filter: "blur(0px)",
    opacity: 1,
    scale: 1,
  },
};

function MarkerCircle({
  icon,
  size,
  color,
  iconFill = false,
  borderColor,
  borderWidth = 1.5,
}: MarkerCircleProps) {
  const inset = iconFill ? 0 : 4;

  const colorStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-color": chartCssVars.markerForeground,
    "--chart-font-size": `${size * 0.5}px`,
  };

  return (
    <g>
      <circle
        cx={0}
        cy={2}
        fill="var(--color-black)"
        opacity={0.15}
        r={size / 2}
      />
      <circle
        cx={0}
        cy={0}
        fill={color ?? chartCssVars.markerBackground}
        r={size / 2}
        stroke={borderColor ?? chartCssVars.markerBorder}
        strokeWidth={borderWidth}
      />
      <foreignObject
        height={size - inset * 2}
        width={size - inset * 2}
        x={-size / 2 + inset}
        y={-size / 2 + inset}
      >
        <div
          className="flex size-full items-center justify-center overflow-hidden rounded-full text-(length:--chart-font-size) text-(--chart-color)"
          style={colorStyle}
        >
          {icon}
        </div>
      </foreignObject>
    </g>
  );
}

function MarkerCircleHTML({
  icon,
  size,
  color,
  onClick,
  href,
  target = "_self",
  isClickable = false,
  iconFill = false,
  borderColor,
  borderWidth = 1.5,
}: MarkerCircleProps) {
  const hasAction = isClickable || hasMarkerAction({ href, onClick });
  const inset = iconFill ? 0 : 4;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();

    if (onClick) {
      onClick();
    } else if (href !== undefined && href !== "") {
      if (target === "_blank") {
        window.open(href, "_blank", "noopener,noreferrer");
      } else {
        window.location.href = href;
      }
    }
  };

  const circleStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-background-color": color ?? chartCssVars.markerBackground,
    "--chart-border-color": borderColor ?? chartCssVars.markerBorder,
    "--chart-border-width": `${borderWidth}px`,
    "--chart-color": chartCssVars.markerForeground,
    "--chart-font-size": `${size * 0.5}px`,
    "--chart-padding": `${inset}px`,
  };

  return (
    <motion.div
      className={cn(
        "relative flex size-full items-center justify-center overflow-hidden rounded-full border-(length:--chart-border-width) border-(--chart-border-color) bg-(--chart-background-color) p-(--chart-padding) text-(length:--chart-font-size) text-(--chart-color) shadow-lg",
        hasAction && "cursor-pointer"
      )}
      onClick={hasAction ? handleClick : undefined}
      style={circleStyle}
      transition={{ damping: 17, stiffness: 400, type: "spring" }}
      whileHover={
        hasAction
          ? { boxShadow: "0 4px 20px rgba(0,0,0,0.25)", scale: 1.15 }
          : undefined
      }
      whileTap={hasAction ? { scale: 0.95 } : undefined}
    >
      {icon}
    </motion.div>
  );
}

const getCirclePosition = (index: number, total: number) => {
  const startAngle = -90 - FAN_ANGLE / 2;
  const angleStep = total > 1 ? FAN_ANGLE / (total - 1) : 0;
  const angle = startAngle + index * angleStep;
  const radians = (angle * Math.PI) / 180;

  return {
    x: Math.cos(radians) * FAN_RADIUS,
    y: Math.sin(radians) * FAN_RADIUS,
  };
};

const stopPropagation = (e: React.MouseEvent) => {
  e.stopPropagation();
};

function resolveStemOpacity(isHovered: boolean, isActive: boolean) {
  if (isHovered) {
    return 1;
  }

  return isActive ? 0 : 0.6;
}

function MarkerStem({
  isActive = false,
  isHovered,
  lineHeight = 0,
  offset,
  showLine = true,
  size,
}: Pick<MarkerGroupProps, "isActive" | "lineHeight" | "showLine"> & {
  isHovered: boolean;
  offset: number;
  size: number;
}) {
  if (!showLine || lineHeight <= 0) {
    return null;
  }

  return (
    <motion.line
      animate={{ strokeOpacity: resolveStemOpacity(isHovered, isActive) }}
      className="pointer-events-none"
      initial={{ strokeOpacity: 0.6 }}
      stroke={chartCssVars.markerBorder}
      strokeDasharray="4,4"
      strokeLinecap="round"
      strokeWidth={1}
      transition={{ duration: 0.2, ease: "easeOut" }}
      x1={0}
      x2={0}
      y1={size / 2 + 4}
      y2={lineHeight + offset}
    />
  );
}

function MarkerCountBadge({ count, size }: { count: number; size: number }) {
  return (
    <motion.g
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0 }}
      initial={{ opacity: 0, scale: 0 }}
      transition={{ damping: 20, stiffness: 400, type: "spring" }}
    >
      <circle
        cx={size / 2 + 2}
        cy={-size / 2 - 2}
        fill={chartCssVars.badgeBackground}
        r={9}
      />
      <text
        dominantBaseline="central"
        fill={chartCssVars.badgeForeground}
        fontSize={11}
        fontWeight={600}
        textAnchor="middle"
        x={size / 2 + 2}
        y={-size / 2 - 2}
      >
        {count}
      </text>
    </motion.g>
  );
}

function MarkerFan({
  borderColor,
  borderWidth,
  iconFill,
  markers,
  open,
  size,
}: Pick<
  MarkerGroupProps,
  "borderColor" | "borderWidth" | "iconFill" | "markers"
> & { open: boolean; size: number }) {
  const colorStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-background-color": chartCssVars.markerBorder,
  };

  return (
    <>
      <AnimatePresence mode="sync">
        {open &&
          markers.map((marker, index) => {
            const position = getCirclePosition(index, markers.length);

            return (
              <motion.div
                animate={{
                  opacity: 1,
                  scale: 1,
                  x: position.x,
                  y: position.y,
                }}
                className="absolute"
                exit={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                key={`fan-${marker.title}`}
                style={{
                  height: size,
                  left: -size / 2,
                  top: -size / 2,
                  width: size,
                }}
                transition={{
                  damping: 22,
                  delay: index * 0.04,
                  stiffness: 400,
                  type: "spring",
                }}
              >
                <MarkerCircleHTML
                  borderColor={borderColor}
                  borderWidth={borderWidth}
                  color={marker.color}
                  href={marker.href}
                  icon={marker.icon}
                  iconFill={iconFill}
                  isClickable={hasMarkerAction(marker)}
                  onClick={() => {
                    marker.onClick?.();
                  }}
                  size={size}
                  target={marker.target}
                />
              </motion.div>
            );
          })}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.div
            animate={{ opacity: 0.5, scale: 1 }}
            className="absolute"
            exit={{ opacity: 0, scale: 0 }}
            initial={{ opacity: 0, scale: 0 }}
            style={{
              height: size * 0.5,
              left: -size * 0.25,
              top: -size * 0.25,
              width: size * 0.5,
            }}
            transition={{ damping: 20, stiffness: 400, type: "spring" }}
          >
            <div
              className="size-full rounded-full bg-(--chart-background-color)"
              style={colorStyle}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export function MarkerGroup({
  x,
  y,
  markers,
  isActive,
  size = 28,
  onHover,
  containerRef,
  marginLeft = 0,
  marginTop = 0,
  animationDelay = 0,
  animate = true,
  lineHeight,
  showLine,
  forceOpen = false,
  iconFill = false,
  borderColor,
  borderWidth,
  maxFanned,
  isMuted = false,
}: MarkerGroupProps) {
  const [isHovered, setIsHovered] = useState(false);
  const portalContainer = useChartPortalContainer(containerRef);
  const shouldFan = (isHovered || forceOpen) && markers.length > 1;
  const hasMultiple = markers.length > 1;
  const [firstMarker] = markers;

  let currentVariant: "fanned" | "muted" | "visible" = "visible";

  if (shouldFan) {
    currentVariant = "fanned";
  } else if (isMuted) {
    currentVariant = "muted";
  }

  const handleMouseEnter = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsHovered(true);
    onHover?.(markers);
  };

  const handleMouseLeave = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsHovered(false);
    onHover?.(null);
  };

  const portalX = x + marginLeft;
  const portalY = y + marginTop;

  const boxStyle: React.CSSProperties & Record<`--${string}`, string | number> =
    {
      "--chart-height": `${FAN_RADIUS * 2 + size}px`,
      "--chart-left": `${portalX - (FAN_RADIUS + size / 2)}px`,
      "--chart-top": `${portalY - (FAN_RADIUS + size / 2)}px`,
      "--chart-width": `${FAN_RADIUS * 2 + size}px`,
    };

  const positionStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--chart-left": `${FAN_RADIUS + size / 2}px`,
    "--chart-top": `${FAN_RADIUS + size / 2}px`,
  };

  return (
    <>
      <g transform={`translate(${x}, ${y})`}>
        <MarkerStem
          isActive={isActive}
          isHovered={isHovered}
          lineHeight={lineHeight}
          offset={Math.abs(y)}
          showLine={showLine}
          size={size}
        />

        <g
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onMouseMove={stopPropagation}
          className="cursor-pointer"
        >
          <motion.g
            animate={currentVariant}
            initial={animate ? "hidden" : currentVariant}
            transition={{
              damping: 25,
              delay: animationDelay,
              stiffness: 300,
              type: "spring",
            }}
            variants={markerEntranceVariants}
          >
            <rect
              fill="transparent"
              height={size * 1.5}
              width={size * 1.5}
              x={-size * 0.75}
              y={-size}
            />

            <MarkerCircle
              borderColor={borderColor}
              borderWidth={borderWidth}
              color={firstMarker?.color}
              icon={firstMarker?.icon}
              iconFill={iconFill}
              size={size}
            />

            <AnimatePresence>
              {hasMultiple && !shouldFan ? (
                <MarkerCountBadge count={markers.length} size={size} />
              ) : null}
            </AnimatePresence>
          </motion.g>
        </g>
      </g>

      {portalContainer &&
        createPortal(
          <div
            className={cn(
              "absolute top-(--chart-top) left-(--chart-left) z-100 h-(--chart-height) w-(--chart-width)",
              shouldFan ? "pointer-events-auto" : "pointer-events-none"
            )}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onMouseMove={stopPropagation}
            style={boxStyle}
          >
            <div
              className="absolute top-(--chart-top) left-(--chart-left)"
              style={positionStyle}
            >
              <MarkerFan
                borderColor={borderColor}
                borderWidth={borderWidth}
                iconFill={iconFill}
                markers={markers.slice(0, maxFanned)}
                open={shouldFan}
                size={size}
              />
            </div>
          </div>,
          portalContainer
        )}
    </>
  );
}

interface MarkerCircleProps {
  borderColor?: string;
  borderWidth?: number;
  color?: string;
  href?: string;
  icon: React.ReactNode;
  iconFill?: boolean;
  isClickable?: boolean;
  onClick?: () => void;
  size: number;
  target?: "_blank" | "_self";
}

MarkerGroup.displayName = "MarkerGroup";

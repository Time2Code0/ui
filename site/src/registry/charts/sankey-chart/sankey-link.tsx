"use client";

import type {
  SankeyLink as SankeyLinkType,
  SankeyNode as SankeyNodeType,
} from "d3-sankey";
import type { SankeyLinkDatum, SankeyNodeDatum } from "./sankey-context";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";

import { motion, useTransform } from "motion/react";

import { isNumber } from "../chart-utils/type-guards";
import { useMountProgress } from "../chart-utils/use-mount-progress";
import { useSankey } from "./sankey-context";

type NodeOrIndex = SankeyNodeType<SankeyNodeDatum, SankeyLinkDatum> | number;

function getNodeIndex(nodeOrIndex: NodeOrIndex) {
  if (isNumber(nodeOrIndex)) {
    return nodeOrIndex;
  }

  return nodeOrIndex.index;
}

function getNodeObject(nodeOrIndex: NodeOrIndex) {
  if (isNumber(nodeOrIndex)) {
    return null;
  }

  return nodeOrIndex;
}

const defaultColors = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
];

function getDefaultNodeColor(
  node: SankeyNodeType<SankeyNodeDatum, SankeyLinkDatum>
) {
  const index = node.index ?? 0;

  return defaultColors[index % defaultColors.length] ?? "var(--color-chart-1)";
}

export interface SankeyLinkProps {
  /** Opacity when another link/node is hovered. @default 0.1 */
  fadedOpacity?: number;
  /** Custom link color function (overrides gradient) */
  getLinkColor?: (
    link: SankeyLinkType<SankeyNodeDatum, SankeyLinkDatum>,
    index: number
  ) => string;
  /** Return pattern ID for a link, or null/undefined to use gradient/solid color */
  getLinkPattern?: (
    link: SankeyLinkType<SankeyNodeDatum, SankeyLinkDatum>,
    index: number
  ) => string | null | undefined;
  /** Custom function to get node color (for gradient) */
  getNodeColor?: (
    node: SankeyNodeType<SankeyNodeDatum, SankeyLinkDatum>,
    index: number
  ) => string;
  /** Pattern definitions to render in defs. Use the chart pattern components (PatternLines, PatternCircles, etc.) */
  patterns?: React.ReactNode;
  /** Stroke color for links (overrides the default gradient). */
  stroke?: string;
  /** Stroke opacity. @default 0.5 */
  strokeOpacity?: number;
  /** Use gradient from source to target color. @default true */
  useGradient?: boolean;
}

interface AnimatedLinkProps {
  animationDuration: number;
  fadedOpacity: number;
  index: number;
  isFaded: boolean;
  isHighlighted: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  path: string;
  stroke: string;
  strokeOpacity: number;
  totalLinks: number;
  width: number;
}

function AnimatedLink({
  path,
  width,
  stroke,
  strokeOpacity,
  index,
  totalLinks,
  isFaded,
  isHighlighted,
  fadedOpacity,
  animationDuration,
  onMouseEnter,
  onMouseLeave,
}: AnimatedLinkProps) {
  const { enterTransition, revealEpoch } = useSankey();
  const pathRef = useRef<SVGPathElement>(null);
  const [pathLength, setPathLength] = useState(0);

  const linkStartDelay = animationDuration * 0.2;
  const linkAnimDuration = animationDuration * 0.8;

  const staggerDelaySeconds =
    (linkStartDelay + (index / totalLinks) * linkAnimDuration * 0.4) / 1000;

  useLayoutEffect(() => {
    if (pathRef.current) {
      const length = pathRef.current.getTotalLength();
      setPathLength(length);
    }
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- a new `path` changes the measured length
  }, [path]);

  const progress = useMountProgress(
    enterTransition,
    staggerDelaySeconds,
    `${revealEpoch}-${index}`
  );

  const strokeDashoffset = useTransform(progress, [0, 1], [pathLength, 0]);

  const getTargetOpacity = () => {
    if (isFaded) {
      return fadedOpacity;
    }

    if (isHighlighted) {
      return Math.min(1, strokeOpacity * 1.3);
    }

    return strokeOpacity;
  };

  const targetOpacity = getTargetOpacity();

  const dashArray = pathLength > 0 ? `${pathLength} ${pathLength}` : "none";

  const initialOpacity = strokeOpacity ?? 0.5;
  const animatedOpacity = targetOpacity ?? initialOpacity;

  return (
    <motion.path
      animate={{ opacity: animatedOpacity }}
      d={path}
      fill="none"
      initial={{ opacity: initialOpacity }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      ref={pathRef}
      stroke={stroke}
      strokeDasharray={dashArray}
      strokeWidth={Math.max(1, width)}
      className="cursor-pointer"
      style={{ strokeDashoffset }}
      transition={{ duration: 0.18, ease: "easeOut" }}
    />
  );
}

export function SankeyLink({
  stroke,
  strokeOpacity = 0.5,
  fadedOpacity = 0.1,
  useGradient = true,
  getNodeColor,
  getLinkColor,
  patterns,
  getLinkPattern,
}: SankeyLinkProps) {
  const {
    links,
    hoveredNodeIndex,
    hoveredLinkIndex,
    setHoveredLinkIndex,
    setTooltipData,
    animationDuration,
    createPath,
  } = useSankey();

  const getNodeColorFn = useCallback(
    (node: SankeyNodeType<SankeyNodeDatum, SankeyLinkDatum>) => {
      if (getNodeColor) {
        return getNodeColor(node, node.index ?? 0);
      }

      return getDefaultNodeColor(node);
    },
    [getNodeColor]
  );

  const getLinkColorFn = useCallback(
    (link: SankeyLinkType<SankeyNodeDatum, SankeyLinkDatum>, index: number) => {
      if (getLinkColor) {
        return getLinkColor(link, index);
      }

      return stroke ?? "var(--color-chart-1)";
    },
    [getLinkColor, stroke]
  );

  const isAnyHovered = hoveredNodeIndex !== null || hoveredLinkIndex !== null;

  const gradientDefs = useMemo(() => {
    if (
      !useGradient ||
      (stroke !== undefined && stroke !== "") ||
      getLinkColor
    ) {
      return null;
    }

    return links.map((link, index) => {
      const sourceNode = getNodeObject(link.source);
      const targetNode = getNodeObject(link.target);

      const sourceColor = sourceNode
        ? getNodeColorFn(sourceNode)
        : "var(--color-chart-1)";

      const targetColor = targetNode
        ? getNodeColorFn(targetNode)
        : "var(--color-chart-1)";

      const gradientId = `link-gradient-${index}`;

      // WARNING: keep `userSpaceOnUse`; a horizontal link has a zero-height bounding box, which breaks relative gradients.
      const x1 = sourceNode?.x1 ?? 0;
      const x2 = targetNode?.x0 ?? 100;

      return (
        <linearGradient
          gradientUnits="userSpaceOnUse"
          id={gradientId}
          key={gradientId}
          x1={x1}
          x2={x2}
          y1="0"
          y2="0"
        >
          <stop offset="0%" stopColor={sourceColor} stopOpacity={1} />
          <stop offset="100%" stopColor={targetColor} stopOpacity={1} />
        </linearGradient>
      );
    });
  }, [links, useGradient, stroke, getLinkColor, getNodeColorFn]);

  const handleMouseLeave = () => {
    setHoveredLinkIndex(null);
    setTooltipData(null);
  };

  return (
    <g data-slot="sankey-links">
      <defs>
        {patterns}
        {gradientDefs}
      </defs>

      {links.map((link, index) => {
        const path = createPath(link);
        const linkWidth = link.width ?? 1;

        if (!path || path.trim() === "") {
          return null;
        }

        const sIdx = getNodeIndex(link.source);
        const tIdx = getNodeIndex(link.target);

        const sourceIdx = sIdx ?? (isNumber(link.source) ? link.source : -1);

        const targetIdx = tIdx ?? (isNumber(link.target) ? link.target : -1);

        const isHighlighted =
          hoveredLinkIndex === index ||
          hoveredNodeIndex === sourceIdx ||
          hoveredNodeIndex === targetIdx;

        const isFaded = isAnyHovered && !isHighlighted;

        const handleMouseEnter = () => {
          setHoveredLinkIndex(index);
          setTooltipData({
            data: link,
            linkIndex: index,
            type: "link",
            x: 0,
            y: 0,
          });
        };

        let linkStroke: string;
        const patternId = getLinkPattern?.(link, index);

        if ((patternId ?? "") !== "") {
          linkStroke = `url(#${patternId})`;
        } else if (
          useGradient &&
          (stroke === undefined || stroke === "") &&
          !getLinkColor
        ) {
          linkStroke = `url(#link-gradient-${index})`;
        } else {
          linkStroke = getLinkColorFn(link, index);
        }

        return (
          <AnimatedLink
            animationDuration={animationDuration}
            fadedOpacity={fadedOpacity}
            index={index}
            isFaded={isFaded}
            isHighlighted={isHighlighted}
            key={`link-${sourceIdx}-${targetIdx}-${link.width ?? link.value ?? ""}`}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            path={path}
            stroke={linkStroke}
            strokeOpacity={strokeOpacity}
            totalLinks={links.length}
            width={linkWidth}
          />
        );
      })}
    </g>
  );
}

SankeyLink.displayName = "SankeyLink";

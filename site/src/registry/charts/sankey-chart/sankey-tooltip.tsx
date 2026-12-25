"use client";

import type { SankeyLink, SankeyNode } from "d3-sankey";
import type { TooltipRow } from "../chart-tooltip/tooltip-content";
import type { SankeyLinkDatum, SankeyNodeDatum } from "./sankey-context";

import { TooltipBox } from "../chart-tooltip/tooltip-box";
import { TooltipContent } from "../chart-tooltip/tooltip-content";
import { intFmt } from "../chart-utils/formatters";
import { isNumber } from "../chart-utils/type-guards";
import { useSankey } from "./sankey-context";

type NodeOrIndex = SankeyNode<SankeyNodeDatum, SankeyLinkDatum> | number;

function getNodeName(nodeOrIndex: NodeOrIndex, fallbackIndex: number) {
  if (isNumber(nodeOrIndex)) {
    return `Node ${nodeOrIndex}`;
  }

  return nodeOrIndex.name ?? `Node ${fallbackIndex}`;
}

export interface SankeyTooltipProps {
  /** Custom class name */
  className?: string;
  /** Fade the panel out when hover ends. @default true */
  exit?: boolean;
  /** Value formatter function */
  formatValue?: (value: number) => string;
  /** Custom content renderer for link tooltips */
  linkContent?: (props: {
    link: SankeyLink<SankeyNodeDatum, SankeyLinkDatum>;
    index: number;
  }) => React.ReactNode;
  /** Custom content renderer for node tooltips */
  nodeContent?: (props: {
    node: SankeyNode<SankeyNodeDatum, SankeyLinkDatum>;
    index: number;
  }) => React.ReactNode;
  /** Inline styles merged onto the tooltip panel (e.g. background, backdrop blur). */
  panelStyle?: React.CSSProperties;
}

type SankeyChart = ReturnType<typeof useSankey>;

function resolveTooltipPosition(
  tooltipData: SankeyChart["tooltipData"],
  mousePos: SankeyChart["mousePos"],
  margin: SankeyChart["margin"]
) {
  if (!tooltipData) {
    return { x: 0, y: 0 };
  }

  return mousePos
    ? { x: mousePos.x, y: mousePos.y }
    : { x: tooltipData.x + margin.left, y: tooltipData.y + margin.top };
}

function SankeyNodeContent({
  formatValue,
  node,
}: {
  formatValue: (value: number) => string;
  node: SankeyNode<SankeyNodeDatum, SankeyLinkDatum>;
}) {
  const rows: TooltipRow[] = [
    {
      color: "var(--color-chart-1)",
      label: "Sessions",
      value: formatValue(node.value ?? 0),
    },
  ];

  return <TooltipContent rows={rows} title={node.name} />;
}

function SankeyLinkContent({
  formatValue,
  index,
  link,
}: {
  formatValue: (value: number) => string;
  index: number;
  link: SankeyLink<SankeyNodeDatum, SankeyLinkDatum>;
}) {
  const sourceName = getNodeName(link.source, index);
  const targetName = getNodeName(link.target, index);

  const rows: TooltipRow[] = [
    {
      color: "var(--color-foreground-muted)",
      label: "Flow",
      value: formatValue(link.value),
    },
  ];

  return <TooltipContent rows={rows} title={`${sourceName} → ${targetName}`} />;
}

export function SankeyTooltip({
  nodeContent,
  linkContent,
  formatValue = intFmt,
  className = "",
  panelStyle,
  exit = true,
}: SankeyTooltipProps) {
  const {
    tooltipData,
    containerRef,
    width,
    height,
    margin,
    nodes,
    links,
    mousePos,
  } = useSankey();

  const position = resolveTooltipPosition(tooltipData, mousePos, margin);
  let body: React.ReactNode = null;

  const node =
    tooltipData?.type === "node" && tooltipData.nodeIndex !== undefined
      ? nodes[tooltipData.nodeIndex]
      : undefined;

  const link =
    tooltipData?.type === "link" && tooltipData.linkIndex !== undefined
      ? links[tooltipData.linkIndex]
      : undefined;

  if (node && tooltipData?.nodeIndex !== undefined) {
    body = nodeContent ? (
      nodeContent({ index: tooltipData.nodeIndex, node })
    ) : (
      <SankeyNodeContent formatValue={formatValue} node={node} />
    );
  } else if (link && tooltipData?.linkIndex !== undefined) {
    const index = tooltipData.linkIndex;

    body = linkContent ? (
      linkContent({ index, link })
    ) : (
      <SankeyLinkContent formatValue={formatValue} index={index} link={link} />
    );
  }

  return (
    <TooltipBox
      className={className}
      containerHeight={height}
      containerRef={containerRef}
      containerWidth={width}
      exit={exit}
      panelStyle={panelStyle}
      visible={body !== null}
      {...position}
    >
      {body}
    </TooltipBox>
  );
}

SankeyTooltip.displayName = "SankeyTooltip";

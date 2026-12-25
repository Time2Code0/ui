import type { ComponentType, ReactElement, ReactNode } from "react";

import { createElement, Fragment, isValidElement } from "react";

import { isFunction, isObject } from "./type-guards";

// WARNING: match children by display name too; MDX and duplicate bundles can pass a different `Line` reference than the imported one.

interface NamedComponent {
  displayName?: string;
  name?: string;
  [marker: `__${string}`]: boolean | undefined;
}

function isNamedComponent(
  type: ReactElement["type"]
): type is ReactElement["type"] & NamedComponent {
  return isFunction(type) || isObject(type);
}

/** Display name of a component type (`""` for host elements and fragments). */
export function getComponentName(type: ReactElement["type"]) {
  return isNamedComponent(type) ? (type.displayName ?? type.name ?? "") : "";
}

/** Display name of an element's component (`""` for host elements and fragments). */
export function getChartChildName(child: ReactElement) {
  return getComponentName(child.type);
}

/** Whether a component carries a marker such as `Component.__isPostOverlay = true`. */
export function hasComponentMarker(
  type: ReactElement["type"],
  marker: `__${string}`
) {
  return isNamedComponent(type) && type[marker] === true;
}

function isChildIterable(children: ReactNode): children is Iterable<ReactNode> {
  return isObject(children) && Symbol.iterator in children;
}

/** Children as one flat list. Fragments stay as they are. */
export function toChildList(children: ReactNode): ReactNode[] {
  if (!isChildIterable(children)) {
    return [children];
  }

  const list: ReactNode[] = [];

  for (const child of children) {
    list.push(...toChildList(child));
  }

  return list;
}

/** Gives an unkeyed child a key from its position, for lists built from children. */
export function withIndexKey<P extends object>(
  child: ReactElement<P>,
  index: number
) {
  return child.key === null
    ? createElement<P>(child.type, {
        ...child.props,
        key: `chart-child-${index}`,
      })
    : child;
}

/** The prop that every chart child can have, whatever its component is. */
export interface ChartChildProps {
  children?: ReactNode;
}

/** Marker on wrapper components whose single child should inherit clip classification. */
export const CHART_CLIP_PASSTHROUGH = "__chartClipPassthrough" as const;

export function isChartClipPassthrough(type: ReactElement["type"]) {
  return isFunction(type) && hasComponentMarker(type, CHART_CLIP_PASSTHROUGH);
}

const REACT_LAZY_TYPE = Symbol.for("react.lazy");

interface LazyComponentType {
  _init: (payload: LazyComponentType["_payload"]) => ReactElement["type"];
  _payload: object;
  $$typeof: symbol;
}

function isLazyComponentType(type: unknown): type is LazyComponentType {
  return (
    isObject(type) &&
    "$$typeof" in type &&
    type.$$typeof === REACT_LAZY_TYPE &&
    "_init" in type &&
    isFunction(type._init)
  );
}

function isComponentType(
  type: ReactElement["type"]
): type is ComponentType<object> {
  return isFunction(type) || isObject(type);
}

/**
 * Unwrap a `React.lazy` element type to the component it resolves to.
 *
 * Chart children written in a Server Component (e.g. MDX docs) reach the
 * client chart as lazy client references, which hide `displayName` and the
 * `__isChartMarkers` / `__isPostOverlay` flags. Without unwrapping, markers,
 * axes and grids are classified as series and end up inside the reveal clip,
 * which cuts off marker count badges above the plot.
 */
export function resolveLazyChartChild<P>(child: ReactElement<P>) {
  const type: unknown = child.type;

  if (!isLazyComponentType(type)) {
    return child;
  }

  let resolved: ReactElement["type"];

  try {
    resolved = type._init(type._payload);
  } catch {
    return child;
  }

  if (!isComponentType(resolved)) {
    return child;
  }

  const element = createElement(resolved, {
    ...child.props,
    key: child.key ?? undefined,
  });

  return isValidElement<P>(element) ? element : child;
}

/**
 * Unwrap visibility wrappers so `Grid` / axes stay outside the series clip.
 *
 * Use the result to classify a child only — render the lazy-resolved child
 * instead, or a wrapper that hides its child (Studio layer toggles) is bypassed.
 */
export function resolveChartChildElement<P>(
  child: ReactElement<P>
): ReactElement<P> {
  const element = resolveLazyChartChild(child);
  const { props } = element;

  if (
    isChartClipPassthrough(element.type) &&
    isObject(props) &&
    "children" in props &&
    isValidElement<P>(props.children)
  ) {
    return resolveChartChildElement(props.children);
  }

  return element;
}

/**
 * Walk chart children, flattening React fragments (studio often groups layers
 * in `<>...</>`). `P` lists the props that `visitChild` reads. Keep them
 * optional, since any element can be a chart child.
 */
export function forEachChartChild<P extends object = ChartChildProps>(
  children: ReactNode,
  visitChild: (child: ReactElement<P & ChartChildProps>, index: number) => void
) {
  let index = 0;

  const visit = (nodes: ReactNode) => {
    for (const child of toChildList(nodes)) {
      if (!isValidElement<P & ChartChildProps>(child)) {
        continue;
      }

      if (child.type === Fragment) {
        visit(child.props.children);

        continue;
      }

      visitChild(resolveLazyChartChild(child), index);
      index += 1;
    }
  };

  visit(children);
}

/**
 * Depth-first walk over chart children and everything nested inside them
 * (fragments, wrappers). Return `true` from `visit` to skip that element's
 * own children. `P` lists the props that `visit` reads, as in
 * {@link forEachChartChild}.
 */
export function walkChartChildren<P extends object = ChartChildProps>(
  children: ReactNode,
  visit: (child: ReactElement<P & ChartChildProps>) => boolean
) {
  for (const child of toChildList(children)) {
    if (!isValidElement<P & ChartChildProps>(child) || visit(child)) {
      continue;
    }

    walkChartChildren(child.props.children, visit);
  }
}

const VISX_PATTERN_COMPONENT_NAMES = new Set([
  "Lines",
  "Circles",
  "Waves",
  "Hexagons",
  "Path",
  "Pattern",
]);

/** @visx/pattern default exports use short names (e.g. `Lines`); also match *Pattern* displayNames. */
export function isPatternDefComponent(child: ReactElement) {
  const name = getChartChildName(child);

  return name.includes("Pattern") || VISX_PATTERN_COMPONENT_NAMES.has(name);
}

export function isGradientDefComponent(child: ReactElement) {
  return getChartChildName(child).includes("Gradient");
}

/** Gradient or pattern definition — hoisted into the chart's `<defs>` by radial charts. */
export function isChartDefComponent(child: ReactElement) {
  return isGradientDefComponent(child) || isPatternDefComponent(child);
}

const CLIP_EXCLUDED_COMPONENT_NAMES = new Set([
  "Background",
  "Grid",
  "XAxis",
  "YAxis",
  "BarXAxis",
  "BarYAxis",
  "LiveXAxis",
  "LiveYAxis",
]);

const UNDERLAY_COMPONENT_NAMES = new Set([
  "ReferenceArea",
  "BarColumnTrack",
  "Weekends",
  "Deadline",
]);

const POST_OVERLAY_COMPONENT_NAMES = new Set([
  "ChartMarkers",
  "MarkerGroup",
  "ChartBrush",
]);

function isPostOverlayComponent(child: ReactElement) {
  return (
    hasComponentMarker(child.type, "__isChartMarkers") ||
    hasComponentMarker(child.type, "__isPostOverlay") ||
    POST_OVERLAY_COMPONENT_NAMES.has(getChartChildName(child))
  );
}

export interface ChartChildLayers {
  /** Grid, axes, background — outside the series reveal clip. */
  clipExcluded: ReactElement[];
  /** Gradient definitions, rendered inside the chart's `<defs>`. */
  defs: ReactElement[];
  /** Markers and brush — drawn last so they stay interactive. */
  postOverlay: ReactElement[];
  /** Series, pattern defs (patterns wrap their own `<defs>`) and everything else. */
  series: ReactElement[];
  /** Reference areas, weekends, deadlines, column tracks. */
  underlay: ReactElement[];
}

/**
 * Sort chart children into render layers. Fragments are flattened, lazy
 * client references resolved, and clip-passthrough wrappers classified by the
 * child they wrap (but still rendered, so they can hide it). Unkeyed children
 * get an index key so the layer arrays render without key warnings.
 */
export function partitionChartChildren(children: ReactNode) {
  const layers: ChartChildLayers = {
    clipExcluded: [],
    defs: [],
    postOverlay: [],
    series: [],
    underlay: [],
  };

  forEachChartChild(children, (child, index) => {
    const keyed = withIndexKey(child, index);

    const resolved = resolveChartChildElement(child);
    const name = getChartChildName(resolved);

    if (isGradientDefComponent(resolved)) {
      layers.defs.push(keyed);
    } else if (isPatternDefComponent(resolved)) {
      layers.series.push(keyed);
    } else if (isPostOverlayComponent(resolved)) {
      layers.postOverlay.push(keyed);
    } else if (CLIP_EXCLUDED_COMPONENT_NAMES.has(name)) {
      layers.clipExcluded.push(keyed);
    } else if (UNDERLAY_COMPONENT_NAMES.has(name)) {
      layers.underlay.push(keyed);
    } else {
      layers.series.push(keyed);
    }
  });

  return layers;
}

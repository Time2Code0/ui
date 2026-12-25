import { Fragment, isValidElement } from "react";

import { cn } from "cn";

const breakpointsOrder = ["xs", "sm", "md", "lg", "xl", "2xl"] as const;

type Breakpoint = (typeof breakpointsOrder)[number];

type Responsive<T> = Partial<Record<Breakpoint, T>>;

interface SystemProps extends React.ComponentPropsWithRef<"div"> {
  debug?: boolean;
  guideWidth?: number;
}

function System({
  children,
  className,
  debug = false,
  guideWidth = 1,
  ...props
}: SystemProps) {
  const cssVars: React.CSSProperties & Record<`--${string}`, string | number> =
    {
      "--guide-width": `${guideWidth}px`,
    };

  return (
    <div
      className={cn(
        "relative w-full",
        debug
          ? "[--guide-color:rgb(255,204,109)]"
          : "[--guide-color:color-mix(in_oklab,var(--color-foreground)_10%,transparent)]",
        "[container-type:inline-size] before:pointer-events-none before:absolute before:-inset-px before:[border-width:var(--guide-width)] before:border-[var(--guide-color)]",
        className
      )}
      style={cssVars}
      {...props}
    >
      {children}
    </div>
  );
}

type GridBreakpoints = Responsive<number>;

interface GridProps extends React.ComponentPropsWithRef<"div"> {
  columns: number | GridBreakpoints;
  fitContent?: boolean;
  hideGuides?: "row" | "column";
  rows: number | GridBreakpoints;
}

const getFlatBreakpointValues = (breakpoints: GridBreakpoints) => {
  const result: Required<GridBreakpoints> = {
    "2xl": 0,
    lg: 0,
    md: 0,
    sm: 0,
    xl: 0,
    xs: 0,
  };

  let currentValue = 0;

  for (const breakpoint of breakpointsOrder) {
    const newValue = breakpoints[breakpoint];

    if (newValue !== undefined && newValue !== 0) {
      currentValue = newValue;
    }

    result[breakpoint] = currentValue;
  }

  return result;
};

type GridStyle = React.CSSProperties & Record<`--${string}`, string | number>;

const getBreakpointStyles = (
  breakpoints: CellBreakpoints,
  property: ResponsiveProperty
) => {
  const styles: GridStyle = {};

  for (const size of breakpointsOrder) {
    styles[`--${size}-${property}`] = breakpoints[size] ?? "initial";
  }

  return styles;
};

const responsiveClassNamesVariants = {
  "cross-column":
    "[--cross-column:var(--xs-cross-column)] sm:[--cross-column:var(--sm-cross-column,var(--xs-cross-column))] md:[--cross-column:var(--md-cross-column,var(--sm-cross-column,var(--xs-cross-column)))] lg:[--cross-column:var(--lg-cross-column,var(--md-cross-column,var(--sm-cross-column,var(--xs-cross-column))))] xl:[--cross-column:var(--xl-cross-column,var(--lg-cross-column,var(--md-cross-column,var(--sm-cross-column,var(--xs-cross-column)))))] 2xl:[--cross-column:var(--2xl-cross-column,var(--xl-cross-column,var(--lg-cross-column,var(--md-cross-column,var(--sm-cross-column,var(--xs-cross-column))))))]",
  "cross-row":
    "[--cross-row:var(--xs-cross-row)] sm:[--cross-row:var(--sm-cross-row,var(--xs-cross-row))] md:[--cross-row:var(--md-cross-row,var(--sm-cross-row,var(--xs-cross-row)))] lg:[--cross-row:var(--lg-cross-row,var(--md-cross-row,var(--sm-cross-row,var(--xs-cross-row))))] xl:[--cross-row:var(--xl-cross-row,var(--lg-cross-row,var(--md-cross-row,var(--sm-cross-row,var(--xs-cross-row)))))] 2xl:[--cross-row:var(--2xl-cross-row,var(--xl-cross-row,var(--lg-cross-row,var(--md-cross-row,var(--sm-cross-row,var(--xs-cross-row))))))]",
  "grid-column":
    "[--grid-column:var(--xs-grid-column)] sm:[--grid-column:var(--sm-grid-column,var(--xs-grid-column))] md:[--grid-column:var(--md-grid-column,var(--sm-grid-column,var(--xs-grid-column)))] lg:[--grid-column:var(--lg-grid-column,var(--md-grid-column,var(--sm-grid-column,var(--xs-grid-column))))] xl:[--grid-column:var(--xl-grid-column,var(--lg-grid-column,var(--md-grid-column,var(--sm-grid-column,var(--xs-grid-column)))))] 2xl:[--grid-column:var(--2xl-grid-column,var(--xl-grid-column,var(--lg-grid-column,var(--md-grid-column,var(--sm-grid-column,var(--xs-grid-column))))))]",

  "grid-columns":
    "[--grid-columns:var(--xs-grid-columns)] sm:[--grid-columns:var(--sm-grid-columns,var(--xs-grid-columns))] md:[--grid-columns:var(--md-grid-columns,var(--sm-grid-columns,var(--xs-grid-columns)))] lg:[--grid-columns:var(--lg-grid-columns,var(--md-grid-columns,var(--sm-grid-columns,var(--xs-grid-columns))))] xl:[--grid-columns:var(--xl-grid-columns,var(--lg-grid-columns,var(--md-grid-columns,var(--sm-grid-columns,var(--xs-grid-columns)))))] 2xl:[--grid-columns:var(--2xl-grid-columns,var(--xl-grid-columns,var(--lg-grid-columns,var(--md-grid-columns,var(--sm-grid-columns,var(--xs-grid-columns))))))]",
  "grid-row":
    "[--grid-row:var(--xs-grid-row)] sm:[--grid-row:var(--sm-grid-row,var(--xs-grid-row))] md:[--grid-row:var(--md-grid-row,var(--sm-grid-row,var(--xs-grid-row)))] lg:[--grid-row:var(--lg-grid-row,var(--md-grid-row,var(--sm-grid-row,var(--xs-grid-row))))] xl:[--grid-row:var(--xl-grid-row,var(--lg-grid-row,var(--md-grid-row,var(--sm-grid-row,var(--xs-grid-row)))))] 2xl:[--grid-row:var(--2xl-grid-row,var(--xl-grid-row,var(--lg-grid-row,var(--md-grid-row,var(--sm-grid-row,var(--xs-grid-row))))))]",
  "grid-rows":
    "[--grid-rows:var(--xs-grid-rows)] sm:[--grid-rows:var(--sm-grid-rows,var(--xs-grid-rows))] md:[--grid-rows:var(--md-grid-rows,var(--sm-grid-rows,var(--xs-grid-rows)))] lg:[--grid-rows:var(--lg-grid-rows,var(--md-grid-rows,var(--sm-grid-rows,var(--xs-grid-rows))))] xl:[--grid-rows:var(--xl-grid-rows,var(--lg-grid-rows,var(--md-grid-rows,var(--sm-grid-rows,var(--xs-grid-rows)))))] 2xl:[--grid-rows:var(--2xl-grid-rows,var(--xl-grid-rows,var(--lg-grid-rows,var(--md-grid-rows,var(--sm-grid-rows,var(--xs-grid-rows))))))]",
};

type ResponsiveProperty = keyof typeof responsiveClassNamesVariants;

const getClassesNames = (property: ResponsiveProperty) =>
  responsiveClassNamesVariants[property];

function isResponsive<T extends string | number>(
  value: T | Responsive<T> | undefined
): value is Responsive<T> {
  return typeof value === "object";
}

function isText(value: string | number): value is string {
  return typeof value === "string";
}

const getGridStyles = (
  grid: GridBreakpoints | number | undefined,
  styleKey: ResponsiveProperty
) => {
  let style: GridStyle = {};
  let className = "";
  let breakpoints: Required<GridBreakpoints> | number = 0;

  if (isResponsive(grid)) {
    style = getBreakpointStyles(grid, styleKey);
    className = getClassesNames(styleKey);
    breakpoints = getFlatBreakpointValues(grid);
  } else if (grid !== undefined) {
    style = { [`--${styleKey}`]: grid };
    className = `[--${styleKey}:${grid}]`;
    breakpoints = grid;
  }

  return [style, className, breakpoints] satisfies [
    GridStyle,
    string,
    Required<GridBreakpoints> | number,
  ];
};

function isChildIterable(
  children: React.ReactNode
): children is Iterable<React.ReactNode> {
  return (
    typeof children === "object" &&
    children !== null &&
    Symbol.iterator in children
  );
}

function toChildList(children: React.ReactNode): React.ReactNode[] {
  if (!isChildIterable(children)) {
    return [children];
  }

  const list: React.ReactNode[] = [];

  for (const child of children) {
    list.push(...toChildList(child));
  }

  return list;
}

function hasSpan(value: string | number | undefined): value is string | number {
  return value !== undefined && value !== "" && value !== 0;
}

const getColRowSpansFromChildren = (children: React.ReactNode) => {
  const result: ColRowSpansResult = {
    "2xl": {
      colSpan: [],
      rowSpan: [],
    },
    lg: {
      colSpan: [],
      rowSpan: [],
    },
    md: {
      colSpan: [],
      rowSpan: [],
    },
    sm: {
      colSpan: [],
      rowSpan: [],
    },
    xl: {
      colSpan: [],
      rowSpan: [],
    },
    xs: {
      colSpan: [],
      rowSpan: [],
    },
  };

  const setValues = (
    props: CellProps,
    propName: "column" | "row",
    resulKey: "colSpan" | "rowSpan"
  ) => {
    const prop = props[propName];

    if (isResponsive(prop)) {
      let currentValue: string | number = "";

      for (const bp of breakpointsOrder) {
        const newValue = prop[bp];

        if (hasSpan(newValue)) {
          currentValue = Number.isNaN(Number(newValue))
            ? newValue
            : Number(newValue);
        }

        result[bp][resulKey].push(currentValue);
      }
    } else if (prop !== undefined) {
      for (const bp of breakpointsOrder) {
        result[bp][resulKey].push(prop);
      }
    }
  };

  for (const child of toChildList(children)) {
    if (isValidElement<CellProps>(child) && child.props.solid === true) {
      setValues(child.props, "column", "colSpan");
      setValues(child.props, "row", "rowSpan");
    }
  }

  return result;
};

const parseRange = (range: string) => {
  const [start, end] = range.split("/").map(Number);

  if (!(start !== undefined && start !== 0 && end !== undefined && end !== 0)) {
    throw new Error(`Invalid numbers in range: ${range}`);
  }

  return [start, end] as const;
};

const getCoordinates = (
  outer: string | number,
  inner: string | number,
  swapCoordinates: boolean
) => {
  const result: number[][] = [];

  const [outerStart, outerEnd] = isText(outer)
    ? parseRange(outer)
    : ([outer, outer + 1] as const);

  const [innerStart, innerEnd] = isText(inner)
    ? parseRange(inner)
    : ([inner, inner + 1] as const);

  if (outerEnd - outerStart > 1) {
    for (let i = outerStart; i < outerEnd - 1; i += 1) {
      for (let j = innerStart; j < innerEnd; j += 1) {
        result.push(swapCoordinates ? [j, i] : [i, j]);
      }
    }
  }

  return result;
};

const extractCoordinates = (coordinates: number[][]) =>
  coordinates.map((i) => `${i[0]}-${i[1]}`);

function Background({
  columns,
  rows,
  hideGuides,
  className,
  colRowSpan,
}: {
  columns: number;
  rows: number;
  hideGuides?: "row" | "column" | undefined;
  className?: string;
  colRowSpan: ColRowSpans;
}) {
  const removeBorderBottomCoordinates: number[][][] = [];
  const removeBorderRightCoordinates: number[][][] = [];

  for (let i = 0; i < colRowSpan.colSpan.length; i += 1) {
    const columnSpan = colRowSpan.colSpan[i];
    const rowSpan = colRowSpan.rowSpan[i];

    if (!(hasSpan(columnSpan) && hasSpan(rowSpan))) {
      continue;
    }

    const removeBorderBottomCoordinatesTmp = getCoordinates(
      rowSpan,
      columnSpan,
      true
    );

    removeBorderBottomCoordinates.push(removeBorderBottomCoordinatesTmp);

    const removeBorderRightCoordinatesTmp = getCoordinates(
      columnSpan,
      rowSpan,
      false
    );

    removeBorderRightCoordinates.push(removeBorderRightCoordinatesTmp);
  }

  const flatRemoveBorderBottom = new Set(
    removeBorderBottomCoordinates.flatMap(extractCoordinates)
  );

  const flatRemoveBorderRight = new Set(
    removeBorderRightCoordinates.flatMap(extractCoordinates)
  );

  return (
    <div className={cn("pointer-events-none z-10 contents", className)}>
      {Array.from({ length: rows }, (_, y) => `row-${y + 1}`).map(
        (rowKey, y) => (
          <Fragment key={rowKey}>
            {Array.from(
              { length: columns },
              (_, x) => `cell-${x + 1}-${y + 1}`
            ).map((cellKey, x) => {
              const cellStyle: GridStyle = { "--x": x + 1, "--y": y + 1 };

              return (
                <div
                  className={cn(
                    "absolute inset-0 col-start-[var(--x)] col-end-[span_1] row-start-[var(--y)] row-end-[span_1] [border-width:var(--guide-width)] border-[var(--guide-color)] [border-left:none] [border-top:none]",
                    y + 1 === rows && "[border-bottom:none]",
                    x + 1 === columns && "[border-right:none]",
                    hideGuides === "row" && "[border-bottom:none]",
                    hideGuides === "column" && "[border-right:none]",
                    flatRemoveBorderBottom.has(`${x + 1}-${y + 1}`) &&
                      "[border-bottom:none]",
                    flatRemoveBorderRight.has(`${x + 1}-${y + 1}`) &&
                      "[border-right:none]"
                  )}
                  key={cellKey}
                  style={cellStyle}
                />
              );
            })}
          </Fragment>
        )
      )}
    </div>
  );
}

function Root({
  children,
  className,
  columns,
  rows,
  hideGuides,
  fitContent = false,
  style,
  ...props
}: GridProps) {
  const colRowSpansResult = getColRowSpansFromChildren(children);
  const fixedHeight = !fitContent || hideGuides !== undefined;

  const [columnStyle, columnClassName, columnsBreakpoints] = getGridStyles(
    columns,
    "grid-columns"
  );

  const [rowStyle, rowClassName, rowsBreakpoints] = getGridStyles(
    rows,
    "grid-rows"
  );

  return (
    <div
      className={cn(
        "relative grid grid-cols-[repeat(var(--grid-columns),minmax(0,1fr))] grid-rows-[repeat(var(--grid-rows),calc(fit-content/var(--grid-rows)))] [border-bottom-width:var(--guide-width)] border-b-[var(--guide-color)] last:border-b-0",
        fixedHeight &&
          "h-(--height) grid-rows-[repeat(var(--grid-rows),var(--row-height))] [--grid-system-width:100cqw] [--row-height:calc(var(--height)/var(--grid-rows))] [--width:calc(var(--grid-system-width)-var(--guide-width))]",
        fixedHeight &&
          (fitContent
            ? "[--height:fit-content]"
            : "[--height:calc(var(--width)/var(--grid-columns)*var(--grid-rows))]"),
        columnClassName,
        rowClassName,
        className
      )}
      data-grid=""
      style={{ ...columnStyle, ...rowStyle, ...style }}
      {...props}
    >
      {children}

      {breakpointsOrder.map((bp, index) => (
        <Background
          className={
            [
              "block sm:hidden",
              "hidden sm:block md:hidden",
              "hidden md:block lg:hidden",
              "hidden lg:block xl:hidden",
              "hidden xl:block 2xl:hidden",
              "hidden 2xl:block",
            ][index]
          }
          colRowSpan={colRowSpansResult[bp]}
          columns={
            isResponsive(columnsBreakpoints)
              ? columnsBreakpoints[bp]
              : columnsBreakpoints
          }
          hideGuides={hideGuides}
          key={bp}
          rows={
            isResponsive(rowsBreakpoints)
              ? rowsBreakpoints[bp]
              : rowsBreakpoints
          }
        />
      ))}
    </div>
  );
}

interface ColRowSpans {
  colSpan: (string | number)[];
  rowSpan: (string | number)[];
}

type ColRowSpansResult = Record<Breakpoint, ColRowSpans>;

type CellBreakpoints = Responsive<string | number>;

interface CellProps extends React.ComponentPropsWithRef<"div"> {
  column?: string | CellBreakpoints;
  row?: string | CellBreakpoints;
  solid?: boolean;
}

function Cell({
  children,
  className,
  column,
  row,
  solid = false,
  style,
  ...props
}: CellProps) {
  let columnStyle: GridStyle | undefined;

  if (isResponsive(column)) {
    columnStyle = getBreakpointStyles(column, "grid-column");
  } else if (column === undefined) {
    columnStyle = undefined;
  } else {
    columnStyle = { "--grid-column": column };
  }

  let rowStyle: GridStyle | undefined;

  if (isResponsive(row)) {
    rowStyle = getBreakpointStyles(row, "grid-row");
  } else if (row === undefined) {
    rowStyle = undefined;
  } else {
    rowStyle = { "--grid-row": row };
  }

  return (
    <div
      className={cn(
        "z-20 [grid-column:var(--grid-column)] [grid-row:var(--grid-row)] p-12",
        isResponsive(column) && getClassesNames("grid-column"),
        isResponsive(row) && getClassesNames("grid-row"),
        className
      )}
      data-grid-cell=""
      data-grid-cell-solid={solid}
      style={{ ...columnStyle, ...rowStyle, ...style }}
      {...props}
    >
      {children}
    </div>
  );
}

function Divider({ className, ...props }: React.ComponentPropsWithRef<"div">) {
  return (
    <div
      className={cn(
        "h-4 [border-bottom-width:var(--guide-width)] border-b-foreground/10",
        className
      )}
      {...props}
    />
  );
}

interface CrossProps extends React.ComponentPropsWithRef<"div"> {
  column?: number | CellBreakpoints;
  row?: number | CellBreakpoints;
  size?: number;
}

function Cross({
  className,
  size = 16,
  style,
  column,
  row,
  ...props
}: CrossProps) {
  const columnStyle: GridStyle = isResponsive(column)
    ? getBreakpointStyles(column, "cross-column")
    : { "--cross-column": `${column}` };

  const rowStyle: GridStyle = isResponsive(row)
    ? getBreakpointStyles(row, "cross-row")
    : { "--cross-row": `${row}` };

  const crossStyle: GridStyle = {
    "--cross-half-size":
      "calc((var(--cross-size) / 2) + var(--guide-width) - 0.5px)",
    "--cross-size": `${size}px`,
    ...columnStyle,
    ...rowStyle,
    ...style,
  };

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-[calc(var(--cross-half-size)_*_-1)] [grid-column-start:var(--cross-column)] [grid-row-start:var(--cross-row)] size-fit",
        isResponsive(column) && getClassesNames("cross-column"),
        isResponsive(row) && getClassesNames("cross-row"),
        className
      )}
      style={crossStyle}
      {...props}
    >
      <div className="absolute h-(--cross-size) w-(--cross-half-size) [border-right-width:var(--guide-width)] border-foreground" />
      <div className="absolute h-(--cross-half-size) w-(--cross-size) [border-bottom-width:var(--guide-width)] border-foreground" />
    </div>
  );
}

export const Grid = Object.assign(Root, {
  Cell,
  Cross,
  Divider,
  System,
});

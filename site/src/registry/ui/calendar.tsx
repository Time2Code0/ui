"use client";

import { DayPicker } from "@daypicker/react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  UnfoldMoreIcon,
} from "@hugeicons/core-free-icons";
import { cn } from "cn";

import { Icon } from "./icon";

export type { DateRange, DayOfWeek, DropdownProps } from "@daypicker/react";

const buttonClassNames = cn(
  "relative flex size-(--cell-size) items-center justify-center rounded-lg text-sm text-foreground not-in-data-selected:hover:bg-accent disabled:pointer-events-none disabled:opacity-50",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4"
);

function CalendarChevron({
  className,
  orientation,
  ...props
}: {
  className?: string;
  orientation?: "left" | "right" | "up" | "down";
}) {
  if (orientation === "left" || orientation === "right") {
    return (
      <Icon
        aria-hidden="true"
        className={cn(className, "rtl:rotate-180")}
        icon={orientation === "left" ? ChevronLeftIcon : ChevronRightIcon}
        {...props}
      />
    );
  }

  return (
    <Icon
      aria-hidden="true"
      className={className}
      icon={UnfoldMoreIcon}
      {...props}
    />
  );
}

export function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  components: userComponents,
  ...props
}: React.ComponentProps<typeof DayPicker>) {
  const defaultClassNames = {
    button_next: buttonClassNames,
    button_previous: buttonClassNames,
    caption_label: "text-sm font-medium flex items-center gap-2 h-full",
    day: "size-(--cell-size) text-sm py-px",
    day_button: cn(
      buttonClassNames,
      "outline-none focus-visible:z-1 focus-visible:ring-3 focus-visible:ring-foreground/50 in-data-disabled:pointer-events-none in-data-disabled:text-foreground-muted/70 in-data-disabled:line-through in-data-outside:text-foreground-muted/70 in-data-selected:bg-foreground in-data-selected:text-background in-data-selected:in-data-outside:text-background in-[.range-end:not(.range-start)]:rounded-s-none in-[.range-middle]:rounded-none in-[.range-middle]:in-data-selected:bg-accent in-[.range-middle]:in-data-selected:text-foreground in-[.range-start:not(.range-end)]:rounded-e-none in-[[data-selected]:not(.range-middle)]:transition-[color,background-color,border-radius,box-shadow]"
    ),
    dropdown: "absolute bg-background inset-0 opacity-0",
    dropdown_root: cn(
      "relative h-8 rounded-lg border px-[calc(--spacing(3)-1px)] has-focus:border-foreground has-focus:ring-3 has-focus:ring-foreground/50",
      "[&_svg]:pointer-events-none [&_svg]:-me-1 [&_svg:not([class*='opacity-'])]:opacity-80 [&_svg:not([class*='size-'])]:size-4"
    ),
    dropdowns:
      "w-full flex items-center text-sm justify-center h-(--cell-size) gap-1.5 *:[span]:font-medium",
    hidden: "invisible",
    month: "w-full",
    month_caption:
      "relative mx-(--cell-size) px-1 mb-1 flex h-(--cell-size) items-center justify-center z-2",
    months: "relative flex flex-col sm:flex-row gap-2",
    nav: "absolute top-0 flex w-full justify-between z-1",
    outside:
      "text-foreground-muted data-selected:bg-accent/50 data-selected:text-foreground-muted",
    range_end: "range-end",
    range_middle: "range-middle",
    range_start: "range-start",
    today:
      "*:after:pointer-events-none *:after:absolute *:after:bottom-1 *:after:start-1/2 *:after:z-1 *:after:size-[3px] *:after:-translate-x-1/2 *:after:rounded-full *:after:bg-foreground [&[data-selected]:not(.range-middle)>*]:after:bg-background [&[data-disabled]>*]:after:bg-foreground/30 *:after:transition-colors",
    week_number:
      "size-(--cell-size) p-0 text-xs font-medium text-foreground-muted/70",
    weekday:
      "size-(--cell-size) p-0 text-xs font-medium text-foreground-muted/70",
  };

  const userClassNames = new Map(Object.entries(classNames ?? {}));

  const mergedClassNames = Object.fromEntries(
    Object.entries(defaultClassNames).map(([key, defaultClassName]) => [
      key,
      cn(defaultClassName, userClassNames.get(key)),
    ])
  );

  const mergedComponents = {
    Chevron: CalendarChevron,
    ...userComponents,
  };

  return (
    <DayPicker
      className={cn("w-fit [--cell-size:--spacing(9)]", className)}
      classNames={mergedClassNames}
      components={mergedComponents}
      data-slot="calendar"
      formatters={{
        formatMonthDropdown: (date) =>
          date.toLocaleString("default", { month: "short" }),
      }}
      mode="single"
      showOutsideDays={showOutsideDays}
      {...props}
    />
  );
}

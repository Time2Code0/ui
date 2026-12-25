"use client";

import type { ReactNode } from "react";

import { cn } from "cn";

import { intFmt } from "../chart-utils/formatters";
import { isNumber } from "../chart-utils/type-guards";

export interface TooltipRow {
  color: string;
  label: string;
  value: string | number;
}

export interface TooltipContentProps {
  /** Optional additional content (e.g., markers) */
  children?: ReactNode;
  rows: TooltipRow[];
  title?: string;
}

export interface TooltipHeaderProps {
  children: ReactNode;
  className?: string;
}

/**
 * Popover-style header row: medium-weight label separated from the body by a
 * full-width border. Use it at the top of custom `ChartTooltip` `content`.
 */
export function TooltipHeader({ children, className }: TooltipHeaderProps) {
  return (
    <div
      className={cn(
        "border-b px-3.5 py-2.5 text-start text-sm font-medium text-foreground",
        className
      )}
    >
      {children}
    </div>
  );
}

TooltipHeader.displayName = "TooltipHeader";

export function TooltipContent({ title, rows, children }: TooltipContentProps) {
  const hasBody = rows.length > 0 || Boolean(children);

  return (
    <div>
      {title !== undefined && title !== "" && (
        <TooltipHeader>{title}</TooltipHeader>
      )}
      {hasBody && (
        <div className="px-3.5 py-3">
          {rows.length > 0 && (
            <div className="space-y-2">
              {rows.map((row) => {
                const colorStyle: React.CSSProperties &
                  Record<`--${string}`, string | number> = {
                  "--chart-background-color": row.color,
                };

                return (
                  <div
                    className="flex items-center justify-between gap-6"
                    key={`${row.label}-${row.color}`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="size-2 shrink-0 rounded-full bg-(--chart-background-color)"
                        style={colorStyle}
                      />
                      <span className="truncate text-sm text-foreground-muted">
                        {row.label}
                      </span>
                    </div>
                    <span className="text-end text-sm font-medium text-foreground tabular-nums">
                      {isNumber(row.value) ? intFmt(row.value) : row.value}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {Boolean(children) && (
            <div
              className={cn(
                "transition-opacity duration-200 ease-out",
                rows.length > 0 && "mt-2"
              )}
            >
              {children}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

TooltipContent.displayName = "TooltipContent";

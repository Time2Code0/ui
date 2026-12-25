"use client";

import type { VariantProps } from "class-variance-authority";
import type { InputProps } from "./input";
import type { TextareaProps } from "./textarea";

import { cva } from "class-variance-authority";
import { cn } from "cn";

import { Input } from "./input";
import { Textarea } from "./textarea";

const inputGroupAddonVariants = cva(
  cn(
    "flex h-auto cursor-text items-center justify-center gap-2 leading-none select-none [&>kbd]:rounded-[calc(var(--radius)-5px)]",
    "**:data-[slot=spinner]:-mx-0.5 [&_svg]:-mx-0.5 in-[[data-slot=input-group]:has([data-slot=input-control],[data-slot=textarea-control])]:[&_svg:not([class*='size-'])]:size-4 not-has-[button]:**:[svg:not([class*='opacity-'])]:opacity-80"
  ),
  {
    defaultVariants: {
      align: "inline-start",
    },
    variants: {
      align: {
        "block-end":
          "order-last w-full justify-start px-[calc(--spacing(3)-1px)] pb-[calc(--spacing(3)-1px)] [.border-t]:pt-[calc(--spacing(3)-1px)] [[data-size=sm]+&]:px-[calc(--spacing(2.5)-1px)]",
        "block-start":
          "order-first w-full justify-start px-[calc(--spacing(3)-1px)] pt-[calc(--spacing(3)-1px)] [.border-b]:pb-[calc(--spacing(3)-1px)] [[data-size=sm]+&]:px-[calc(--spacing(2.5)-1px)]",
        "inline-end":
          // oxlint-disable-next-line outtrue/no-raw-values -- centers the key in the padding of the addon
          "order-last pe-[calc(--spacing(3)-1px)] has-[>:last-child[data-slot=badge]]:-me-1.5 has-[>button]:-me-2 has-[>kbd:last-child]:me-[-0.35rem] [[data-size=sm]+&]:pe-[calc(--spacing(2.5)-1px)]",
        "inline-start":
          // oxlint-disable-next-line outtrue/no-raw-values -- centers the key in the padding of the addon
          "order-first ps-[calc(--spacing(3)-1px)] has-[>:last-child[data-slot=badge]]:-ms-1.5 has-[>button]:-ms-2 has-[>kbd:last-child]:ms-[-0.35rem] [[data-size=sm]+&]:ps-[calc(--spacing(2.5)-1px)]",
      },
    },
  }
);

export function InputGroup({
  className,
  ...props
}: React.ComponentProps<"fieldset">) {
  return (
    <fieldset
      className={cn(
        "relative m-0 inline-flex w-full min-w-0 items-center rounded-lg border bg-background p-0 text-sm text-foreground ring-foreground/30",
        "*:[[data-slot=input-control],[data-slot=textarea-control]]:contents",
        "has-autofill:bg-foreground/5 has-[input:disabled,textarea:disabled]:opacity-50",
        "has-data-[align=block-end]:h-auto has-data-[align=block-end]:flex-col has-data-[align=block-start]:h-auto has-data-[align=block-start]:flex-col has-[textarea]:h-auto",
        "has-[input:focus-visible,textarea:focus-visible]:border-foreground has-[input:focus-visible,textarea:focus-visible]:ring-3 has-[input[aria-invalid],textarea[aria-invalid]]:border-destructive/30 has-[input:focus-visible,textarea:focus-visible]:has-[input[aria-invalid],textarea[aria-invalid]]:border-destructive/60 has-[input:focus-visible,textarea:focus-visible]:has-[input[aria-invalid],textarea[aria-invalid]]:ring-destructive-subtle",
        "has-data-[align=inline-end]:**:[[data-size=sm]_input]:pe-1.5 has-data-[align=inline-start]:**:[[data-size=sm]_input]:ps-1.5 has-data-[align=block-end]:**:[input]:pt-1.5 has-data-[align=block-start]:**:[input]:pb-1.5 has-data-[align=inline-end]:**:[input]:pe-2 has-data-[align=inline-start]:**:[input]:ps-2 has-[[data-align=block-start],[data-align=block-end]]:**:[input]:h-auto",
        "**:[textarea_button]:rounded-[calc(var(--radius-md)-1px)] **:[textarea]:min-h-20.5 **:[textarea]:resize-none **:[textarea]:py-[calc(--spacing(3)-1px)] **:[textarea]:max-sm:min-h-23.5",
        "has-data-[slot=popover-trigger]:**:[input]:[&::-webkit-calendar-picker-indicator]:hidden has-data-[slot=popover-trigger]:**:[input]:[&::-webkit-calendar-picker-indicator]:appearance-none",
        className
      )}
      data-slot="input-group"
      {...props}
    />
  );
}

export function InputGroupAddon({
  className,
  align = "inline-start",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof inputGroupAddonVariants>) {
  return (
    <div
      className={cn(inputGroupAddonVariants({ align }), className)}
      data-align={align}
      data-slot="input-group-addon"
      role="presentation"
      onMouseDown={(e: React.MouseEvent<HTMLDivElement>) => {
        const isInteractive =
          e.target instanceof Element &&
          e.target.closest(
            "button, a, input, select, textarea, [role='button'], [role='combobox'], [role='listbox'], [data-slot='select-trigger']"
          ) !== null;

        if (isInteractive) {
          return;
        }

        e.preventDefault();
        const parent = e.currentTarget.parentElement;

        const input = parent?.querySelector<
          HTMLInputElement | HTMLTextAreaElement
        >("input, textarea");

        if (input && !parent?.querySelector("input:focus, textarea:focus")) {
          input.focus();
        }
      }}
      {...props}
    />
  );
}

export function InputGroupText({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "line-clamp-1 flex items-center gap-2 leading-none whitespace-nowrap text-foreground-muted",
        "**:data-[slot=spinner]:-mx-0.5 [&_svg]:pointer-events-none [&_svg]:-mx-0.5 in-[[data-slot=input-group]:has([data-slot=input-control],[data-slot=textarea-control])]:[&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    />
  );
}

export function InputGroupInput({ className, ...props }: InputProps) {
  return <Input className={className} unstyled {...props} />;
}

export function InputGroupTextarea({ className, ...props }: TextareaProps) {
  return <Textarea className={className} unstyled {...props} />;
}

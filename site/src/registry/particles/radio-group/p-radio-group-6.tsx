"use client";

import { Field, FieldItem, FieldLabel } from "@/registry/ui/field";
import { Fieldset, FieldsetLegend } from "@/registry/ui/fieldset";
import { Radio, RadioGroup } from "@/registry/ui/radio-group";

const items = [
  { label: "System", value: "system" },
  { label: "Light", value: "light" },
  { label: "Dark", value: "dark" },
] as const;

export function Particle() {
  return (
    <Field
      className="gap-4"
      name="theme"
      render={(props) => <Fieldset {...props} />}
    >
      <FieldsetLegend variant="label">Choose a theme</FieldsetLegend>
      <RadioGroup className="flex-row gap-4" defaultValue="system">
        {items.map((item) => (
          <FieldItem key={item.value}>
            {/* oxlint-disable-next-line outtrue/layout-only-classname -- the whole label is clickable */}
            <FieldLabel className="cursor-pointer flex-col">
              <Radio className="peer sr-only absolute" value={item.value} />
              <span className="relative block h-17.5 w-22 cursor-pointer overflow-hidden rounded-lg shadow-xs transition-shadow not-peer-data-checked:opacity-80 peer-data-checked:ring-2 peer-data-checked:ring-foreground/48 peer-data-checked:ring-offset-1 peer-data-checked:ring-offset-background peer-data-disabled:cursor-not-allowed peer-data-disabled:opacity-64">
                {themePreviews[item.value]}
              </span>
              <span className="cursor-pointer not-peer-data-checked:text-foreground-muted">
                {item.label}
              </span>
            </FieldLabel>
          </FieldItem>
        ))}
      </RadioGroup>
    </Field>
  );
}

const themePreviews = {
  dark: (
    <svg
      aria-hidden
      className="size-full"
      fill="none"
      viewBox="0 0 88 70"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path fill="var(--color-neutral-900)" d="M0 0h88v70H0z" />
      <path
        className="shadow-sm"
        fill="var(--color-neutral-800)"
        d="M10 12a4 4 0 0 1 4-4h74v62H10V12Z"
      />
      <circle fill="var(--color-neutral-600)" cx="28" cy="26" r="8" />
      <rect
        fill="var(--color-neutral-700)"
        height="4"
        rx="2"
        width="58"
        x="20"
        y="42"
      />
      <rect
        fill="var(--color-neutral-700)"
        height="4"
        rx="2"
        width="58"
        x="20"
        y="49"
      />
      <rect
        fill="var(--color-neutral-700)"
        height="4"
        rx="2"
        width="29"
        x="20"
        y="56"
      />
    </svg>
  ),
  light: (
    <svg
      aria-hidden
      className="size-full"
      fill="none"
      viewBox="0 0 88 70"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path fill="var(--color-neutral-200)" d="M0 0h88v70H0z" />
      <path
        className="fill-white shadow-sm"
        d="M10 12a4 4 0 0 1 4-4h74v62H10V12Z"
      />
      <circle fill="var(--color-neutral-300)" cx="28" cy="26" r="8" />
      <rect
        fill="var(--color-neutral-200)"
        height="4"
        rx="2"
        width="58"
        x="20"
        y="42"
      />
      <rect
        fill="var(--color-neutral-200)"
        height="4"
        rx="2"
        width="58"
        x="20"
        y="49"
      />
      <rect
        fill="var(--color-neutral-200)"
        height="4"
        rx="2"
        width="29"
        x="20"
        y="56"
      />
    </svg>
  ),
  system: (
    <svg
      aria-hidden
      className="size-full"
      fill="none"
      viewBox="0 0 88 70"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path fill="var(--color-neutral-200)" d="M0 0h44v70H0z" />
      <path fill="var(--color-neutral-900)" d="M44 0h44v70H44z" />
      <path
        className="fill-white shadow-sm"
        d="M10 12a4 4 0 0 1 4-4h30v62H10V12Z"
      />
      <circle fill="var(--color-neutral-300)" cx="28" cy="26" r="8" />
      <path
        fill="var(--color-neutral-200)"
        d="M20 44a2 2 0 0 1 2-2h22v4H22a2 2 0 0 1-2-2ZM20 51a2 2 0 0 1 2-2h22v4H22a2 2 0 0 1-2-2ZM20 58a2 2 0 0 1 2-2h22v4H22a2 2 0 0 1-2-2Z"
      />
      <path
        className="shadow-sm"
        fill="var(--color-neutral-800)"
        d="M54 12a4 4 0 0 1 4-4h30v62H54V12Z"
      />
      <circle fill="var(--color-neutral-600)" cx="72" cy="26" r="8" />
      <path
        fill="var(--color-neutral-700)"
        d="M64 44a2 2 0 0 1 2-2h22v4H66a2 2 0 0 1-2-2ZM64 51a2 2 0 0 1 2-2h22v4H66a2 2 0 0 1-2-2ZM64 58a2 2 0 0 1 2-2h22v4H66a2 2 0 0 1-2-2Z"
      />
    </svg>
  ),
} as const;

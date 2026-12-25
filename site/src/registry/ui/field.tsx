"use client";

import { useMemo } from "react";

import { Field as FieldPrimitive } from "@base-ui/react/field";
import { cn } from "cn";

export function Field({ className, ...props }: FieldPrimitive.Root.Props) {
  return (
    <FieldPrimitive.Root
      className={cn("flex flex-col items-start gap-2", className)}
      data-slot="field"
      {...props}
    />
  );
}

export function FieldLabel({
  className,
  ...props
}: FieldPrimitive.Label.Props) {
  return (
    <FieldPrimitive.Label
      className={cn(
        "inline-flex items-center gap-2 text-sm/4 font-medium text-foreground data-disabled:opacity-50",
        className
      )}
      data-slot="field-label"
      {...props}
    />
  );
}

export function FieldItem({ className, ...props }: FieldPrimitive.Item.Props) {
  return (
    <FieldPrimitive.Item
      className={cn("flex", className)}
      data-slot="field-item"
      {...props}
    />
  );
}

export function FieldDescription({
  className,
  ...props
}: FieldPrimitive.Description.Props) {
  return (
    <FieldPrimitive.Description
      className={cn("text-xs text-foreground-muted", className)}
      data-slot="field-description"
      {...props}
    />
  );
}

export function FieldError({
  children,
  className,
  errors,
  ...props
}: FieldPrimitive.Error.Props & {
  errors?: ({ message?: string } | undefined)[];
}) {
  const errorMessages = useMemo(() => {
    if (errors === undefined || errors.length === 0) {
      return null;
    }

    const uniqueErrors = [
      ...new Map(errors.map((error) => [error?.message, error])).values(),
    ];

    if (uniqueErrors.length === 1) {
      return uniqueErrors[0]?.message;
    }

    return (
      <ul className="ms-4 flex list-disc flex-col gap-1">
        {uniqueErrors.map(
          (error) =>
            error?.message !== undefined &&
            error.message !== "" && <li key={error.message}>{error.message}</li>
        )}
      </ul>
    );
  }, [errors]);

  const hasChildren = Boolean(children);
  const content = hasChildren ? children : errorMessages;
  const hasContent = Boolean(content);

  if (!hasContent) {
    return null;
  }

  return (
    <FieldPrimitive.Error
      className={cn("text-xs text-destructive-foreground", className)}
      data-slot="field-error"
      {...props}
    >
      {content}
    </FieldPrimitive.Error>
  );
}

export const FieldControl: typeof FieldPrimitive.Control =
  FieldPrimitive.Control;

export const FieldValidity: typeof FieldPrimitive.Validity =
  FieldPrimitive.Validity;

"use client";

import { Field, FieldLabel, FieldValidity } from "@/registry/ui/field";
import { Input } from "@/registry/ui/input";

export function Particle() {
  return (
    <Field>
      <FieldLabel>Email</FieldLabel>
      <Input placeholder="Enter your email" required type="email" />
      <FieldValidity>
        {(validity) => (
          <div className="flex w-full flex-col gap-2">
            {validity.error && (
              <p className="text-xs text-destructive-foreground">
                {validity.error}
              </p>
            )}
            <div className="w-full rounded-md bg-background-muted p-2">
              <pre className="max-h-60 [scrollbar-width:none] overflow-y-auto font-mono text-xs">
                {JSON.stringify(validity, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </FieldValidity>
    </Field>
  );
}

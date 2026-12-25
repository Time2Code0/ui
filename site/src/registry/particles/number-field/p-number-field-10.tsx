"use client";

import { useState } from "react";

import { z } from "zod";

import { Button } from "@/registry/ui/button";
import { Field } from "@/registry/ui/field";
import { Form } from "@/registry/ui/form-baseui";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
  NumberFieldScrubArea,
} from "@/registry/ui/number-field";

const schema = z.object({
  quantity: z.coerce
    .number({ error: "Please enter a quantity." })
    .min(1, { error: "Quantity must be at least 1." })
    .max(100, { error: "Maximum quantity is 100." }),
});

export function Particle() {
  const [loading, setLoading] = useState(false);

  const handleFormSubmit = (values: { quantity: number | null }) => {
    const result = schema.safeParse(values);
    setLoading(true);
    setTimeout(() => {
      setLoading(false);

      if (result.success) {
        alert(`Quantity: ${result.data.quantity}`);
      }
    }, 800);
  };

  return (
    <Form
      className="flex w-full max-w-64 flex-col gap-4"
      onFormSubmit={handleFormSubmit}
    >
      <Field name="quantity">
        <NumberField defaultValue={1} max={100} min={1}>
          <NumberFieldScrubArea label="Quantity" />
          <NumberFieldGroup>
            <NumberFieldDecrement />
            <NumberFieldInput />
            <NumberFieldIncrement />
          </NumberFieldGroup>
        </NumberField>
      </Field>

      <Button loading={loading} type="submit">
        Submit
      </Button>
    </Form>
  );
}

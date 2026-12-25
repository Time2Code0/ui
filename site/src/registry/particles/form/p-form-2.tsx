"use client";

import { useState } from "react";

import { z } from "zod";

import { Button } from "@/registry/ui/button";
import { Field, FieldError, FieldLabel } from "@/registry/ui/field";
import { Form } from "@/registry/ui/form-baseui";
import { Input } from "@/registry/ui/input";

const schema = z.object({
  age: z.coerce
    .number({ error: "Please enter a number." })
    .positive({ error: "Number must be positive." }),
  name: z.string().min(1, { error: "Please enter a name." }),
});

export function Particle() {
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleFormSubmit = (values: { age: string; name: string }) => {
    const result = schema.safeParse(values);
    setLoading(true);
    setTimeout(() => {
      setLoading(false);

      if (result.success) {
        setErrors({});
        alert(`Name: ${result.data.name}\nAge: ${result.data.age}`);
      } else {
        setErrors(
          Object.fromEntries(
            result.error.issues.map(({ message, path }) => [
              path.join("."),
              message,
            ])
          )
        );
      }
    }, 800);
  };

  return (
    <Form
      className="flex w-full max-w-64 flex-col gap-4"
      errors={errors}
      onFormSubmit={handleFormSubmit}
    >
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input placeholder="Enter name" />
        <FieldError />
      </Field>
      <Field name="age">
        <FieldLabel>Age</FieldLabel>
        <Input placeholder="Enter age" />
        <FieldError />
      </Field>
      <Button loading={loading} type="submit">
        Submit
      </Button>
    </Form>
  );
}

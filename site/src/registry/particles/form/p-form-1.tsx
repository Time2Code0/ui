"use client";

import { useState } from "react";

import { Button } from "@/registry/ui/button";
import { Field, FieldError, FieldLabel } from "@/registry/ui/field";
import { Form } from "@/registry/ui/form-baseui";
import { Input } from "@/registry/ui/input";

export function Particle() {
  const [loading, setLoading] = useState(false);

  const handleFormSubmit = ({ email }: { email: string }) => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      alert(`Email: ${email}`);
    }, 800);
  };

  return (
    <Form
      className="flex w-full max-w-64 flex-col gap-4"
      onFormSubmit={handleFormSubmit}
    >
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input placeholder="you@example.com" required type="email" />
        <FieldError>Please enter a valid email.</FieldError>
      </Field>
      <Button loading={loading} type="submit">
        Submit
      </Button>
    </Form>
  );
}

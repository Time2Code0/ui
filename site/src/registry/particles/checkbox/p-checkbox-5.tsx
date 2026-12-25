"use client";

import { useState } from "react";

import { Button } from "@/registry/ui/button";
import { Checkbox } from "@/registry/ui/checkbox";
import { Field, FieldLabel } from "@/registry/ui/field";
import { Form } from "@/registry/ui/form-baseui";

export function Particle() {
  const [loading, setLoading] = useState(false);

  const handleFormSubmit = ({ terms }: { terms: boolean }) => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      alert(`Terms: ${terms ? "accepted" : "declined"}`);
    }, 800);
  };

  return (
    <Form
      className="flex w-auto flex-col gap-4"
      onFormSubmit={handleFormSubmit}
    >
      <Field name="terms">
        <FieldLabel>
          <Checkbox defaultChecked value="yes" />
          Accept terms and conditions
        </FieldLabel>
      </Field>
      <Button loading={loading} type="submit">
        Submit
      </Button>
    </Form>
  );
}

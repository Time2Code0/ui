"use client";

import { useState } from "react";

import { Button } from "@/registry/ui/button";
import { Checkbox } from "@/registry/ui/checkbox";
import { CheckboxGroup } from "@/registry/ui/checkbox-group";
import { Field, FieldItem, FieldLabel } from "@/registry/ui/field";
import { Fieldset, FieldsetLegend } from "@/registry/ui/fieldset";
import { Form } from "@/registry/ui/form-baseui";

export function Particle() {
  const [loading, setLoading] = useState(false);

  const handleFormSubmit = ({ frameworks }: { frameworks: string[] }) => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      alert(`Selected: ${frameworks.join(", ") || "none"}`);
    }, 800);
  };

  return (
    <Form
      className="flex w-full max-w-40 flex-col gap-4"
      onFormSubmit={handleFormSubmit}
    >
      <Field name="frameworks" render={(props) => <Fieldset {...props} />}>
        <FieldsetLegend variant="label">Frameworks</FieldsetLegend>
        <CheckboxGroup defaultValue={["next"]}>
          <FieldItem>
            <FieldLabel>
              <Checkbox value="next" />
              Next.js
            </FieldLabel>
          </FieldItem>
          <FieldItem>
            <FieldLabel>
              <Checkbox value="vite" />
              Vite
            </FieldLabel>
          </FieldItem>
          <FieldItem>
            <FieldLabel>
              <Checkbox value="astro" />
              Astro
            </FieldLabel>
          </FieldItem>
        </CheckboxGroup>
      </Field>
      <Button loading={loading} type="submit">
        Submit
      </Button>
    </Form>
  );
}

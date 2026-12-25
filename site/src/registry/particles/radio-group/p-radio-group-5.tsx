"use client";

import { useState } from "react";

import { Button } from "@/registry/ui/button";
import { Field, FieldItem, FieldLabel } from "@/registry/ui/field";
import { Fieldset, FieldsetLegend } from "@/registry/ui/fieldset";
import { Form } from "@/registry/ui/form-baseui";
import { Radio, RadioGroup } from "@/registry/ui/radio-group";

export function Particle() {
  const [loading, setLoading] = useState(false);

  const handleFormSubmit = ({ frameworks }: { frameworks: string }) => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      alert(`Selected: ${frameworks}`);
    }, 800);
  };

  return (
    <Form
      className="flex w-full max-w-40 flex-col gap-4"
      onFormSubmit={handleFormSubmit}
    >
      <Field
        className="gap-2"
        name="frameworks"
        render={(props) => <Fieldset {...props} />}
      >
        <FieldsetLegend variant="label">Frameworks</FieldsetLegend>
        <RadioGroup defaultValue="next">
          <FieldItem>
            <FieldLabel>
              <Radio value="next" /> Next.js
            </FieldLabel>
          </FieldItem>
          <FieldItem>
            <FieldLabel>
              <Radio value="vite" /> Vite
            </FieldLabel>
          </FieldItem>
          <FieldItem>
            <FieldLabel>
              <Radio value="astro" /> Astro
            </FieldLabel>
          </FieldItem>
        </RadioGroup>
      </Field>
      <Button loading={loading} type="submit">
        Submit
      </Button>
    </Form>
  );
}

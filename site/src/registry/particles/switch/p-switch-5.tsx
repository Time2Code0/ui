"use client";

import { useState } from "react";

import { Button } from "@/registry/ui/button";
import { Field, FieldLabel } from "@/registry/ui/field";
import { Form } from "@/registry/ui/form-baseui";
import { Switch } from "@/registry/ui/switch";

export function Particle() {
  const [loading, setLoading] = useState(false);

  const handleFormSubmit = ({ marketing }: { marketing: boolean }) => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      alert(`Marketing emails: ${marketing ? "on" : "off"}`);
    }, 800);
  };

  return (
    <Form className="flex flex-col gap-4" onFormSubmit={handleFormSubmit}>
      <Field name="marketing">
        <FieldLabel>
          <Switch defaultChecked name="marketing" />
          Enable marketing emails
        </FieldLabel>
      </Field>
      <Button loading={loading} type="submit">
        Submit
      </Button>
    </Form>
  );
}

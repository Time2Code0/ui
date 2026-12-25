"use client";

import { useState } from "react";

import { Button } from "@/registry/ui/button";
import { Field, FieldError, FieldLabel } from "@/registry/ui/field";
import { Form } from "@/registry/ui/form-baseui";
import { Textarea } from "@/registry/ui/textarea";

export function Particle() {
  const [loading, setLoading] = useState(false);

  const handleFormSubmit = ({ message }: { message: string }) => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      alert(`Message: ${message}`);
    }, 800);
  };

  return (
    <Form
      className="flex w-full max-w-64 flex-col gap-4"
      onFormSubmit={handleFormSubmit}
    >
      <Field>
        <FieldLabel>Message</FieldLabel>
        <Textarea
          name="message"
          placeholder="Type your message here"
          required
        />
        <FieldError>This field is required.</FieldError>
      </Field>
      <Button loading={loading} type="submit">
        Submit
      </Button>
    </Form>
  );
}

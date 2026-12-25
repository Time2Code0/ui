"use client";

import { useState } from "react";

import { Button } from "@/registry/ui/button";
import { Checkbox } from "@/registry/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/registry/ui/field";
import { Form } from "@/registry/ui/form-baseui";
import { Input } from "@/registry/ui/input";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/registry/ui/select";

interface ProfileValues {
  email: string;
  fullName: string;
  newsletter: boolean;
  role: string | null;
}

export function Particle() {
  const [loading, setLoading] = useState(false);

  const handleFormSubmit = ({
    email,
    fullName,
    newsletter,
    role,
  }: ProfileValues) => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      alert(
        `Full name: ${fullName}\nEmail: ${email}\nRole: ${role ?? "none"}\nNewsletter: ${newsletter ? "yes" : "no"}`
      );
    }, 800);
  };

  return (
    <Form
      className="flex w-full flex-col gap-4"
      onFormSubmit={handleFormSubmit}
    >
      <Field name="fullName">
        <FieldLabel>
          Full Name <span className="text-destructive">*</span>
        </FieldLabel>
        <Input placeholder="John Doe" required type="text" />
        <FieldError>Please enter a valid name.</FieldError>
      </Field>

      <Field name="email">
        <FieldLabel>
          Email <span className="text-destructive">*</span>
        </FieldLabel>
        <Input placeholder="john@example.com" required type="email" />
        <FieldError>Please enter a valid email.</FieldError>
      </Field>

      <Field name="role">
        <FieldLabel>Role</FieldLabel>
        <Select
          items={[
            { label: "Select your role", value: null },
            { label: "Developer", value: "developer" },
            { label: "Designer", value: "designer" },
            { label: "Product Manager", value: "manager" },
            { label: "Other", value: "other" },
          ]}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectPopup>
            <SelectItem value="developer">Developer</SelectItem>
            <SelectItem value="designer">Designer</SelectItem>
            <SelectItem value="manager">Product Manager</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectPopup>
        </Select>
        <FieldDescription>This is an optional field</FieldDescription>
      </Field>

      <Field name="newsletter">
        <div className="flex items-center gap-2">
          <Checkbox />
          <FieldLabel>
            <span className="cursor-pointer">Subscribe to newsletter</span>
          </FieldLabel>
        </div>
      </Field>

      <Button loading={loading} type="submit">
        Submit
      </Button>
    </Form>
  );
}

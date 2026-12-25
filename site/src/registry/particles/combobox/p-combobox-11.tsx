"use client";

import { useState } from "react";

import { Button } from "@/registry/ui/button";
import {
  Combobox,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
} from "@/registry/ui/combobox";
import { Field, FieldError, FieldLabel } from "@/registry/ui/field";
import { Form } from "@/registry/ui/form-baseui";

const items = [
  { label: "Apple", value: "apple" },
  { label: "Banana", value: "banana" },
  { label: "Orange", value: "orange" },
  { label: "Grape", value: "grape" },
  { label: "Strawberry", value: "strawberry" },
  { label: "Mango", value: "mango" },
  { label: "Pineapple", value: "pineapple" },
  { label: "Kiwi", value: "kiwi" },
  { label: "Peach", value: "peach" },
  { label: "Pear", value: "pear" },
];

type Item = (typeof items)[number];

export function Particle() {
  const [loading, setLoading] = useState(false);

  const handleFormSubmit = ({ item }: { item: string }) => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      alert(`Favorite item: ${item}`);
    }, 800);
  };

  return (
    <Form
      className="flex w-full max-w-64 flex-col gap-4"
      onFormSubmit={handleFormSubmit}
    >
      <Field name="item">
        <FieldLabel>Favorite item</FieldLabel>
        <Combobox items={items} required>
          <ComboboxInput placeholder="Select an item…" />
          <ComboboxPopup>
            <ComboboxEmpty>No results found.</ComboboxEmpty>
            <ComboboxList>
              {(item: Item) => (
                <ComboboxItem key={item.value} value={item}>
                  {item.label}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxPopup>
        </Combobox>
        <FieldError>Please select a item.</FieldError>
      </Field>
      <Button loading={loading} type="submit">
        Submit
      </Button>
    </Form>
  );
}

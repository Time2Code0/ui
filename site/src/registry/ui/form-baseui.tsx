"use client";

import { Form as FormPrimitive } from "@base-ui/react/form";

export function Form<
  FormValues extends FormPrimitive.Values = FormPrimitive.Values,
>(props: FormPrimitive.Props<FormValues>) {
  return <FormPrimitive<FormValues> data-slot="form" {...props} />;
}

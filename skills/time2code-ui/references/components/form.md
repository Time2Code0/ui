# Form

## When to use

- Structured form validation and submission flows.
- Forms with field-level labels, descriptions, and errors.
- Integrations with external form libraries (for example React Hook Form / TanStack Form).

## Install

```bash
npx time2code add form-baseui
```

## Canonical imports

```tsx
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Form } from "@/components/ui/form-baseui"
import { Input } from "@/components/ui/input"
```

The registry item and file are called `form-baseui` (not `form`), so the import path is `@/components/ui/form-baseui`.

## Minimal pattern

```tsx
<Form onFormSubmit={(values) => {/* values.email */}}>
  <Field name="email">
    <FieldLabel>Email</FieldLabel>
    <Input type="email" required />
    <FieldDescription>Used for account updates</FieldDescription>
    <FieldError>Please enter a valid email.</FieldError>
  </Field>
</Form>
```

## Patterns from particles

- `Form` usage in particles is intentionally lightweight; use the Base UI forms handbook patterns below for deeper validation/library integrations.
- **Dialog / drawer:** Header **outside** the form; **`Form className="contents"`** wraps **panel + footer** only (`p-dialog-1`, `p-drawer-12`).

## Patterns from Base UI forms

- **Submission mode**: prefer `onFormSubmit`; it runs after validation, prevents the native submission and passes the values keyed by field `name`. Type them with `<Form<{ email: string }> onFormSubmit={({ email }) => …}>`. Use `onSubmit` for native `FormData` handling.
- **Field naming**: set `name` on each field/control flow so values are included in submission.
- **Accessible names**: prefer visible labels (`FieldLabel`, `SelectLabel`, etc.); use `aria-label` only when no visible label exists.
- **Grouped controls**: for radio/checkbox groups or multi-control sections, use fieldset-style grouping (`Fieldset` + `FieldItem`) instead of ad-hoc wrappers.
- **Validation rendering**: pair constraints/custom validation with `FieldError`; keep error output semantically tied to the same field.
- **Textarea integration**: use `Textarea` directly inside `Field`; it already integrates with Base UI field control semantics, so `FieldControl render={...}` is not required for standard textarea usage.
- **External library integration**: when using RHF/TanStack, forward refs/input refs to the underlying control and map invalid/touched/dirty state into `Field`.

## Common pitfalls

- Using `Form` without field-level structure (`Field`, label, error).
- Missing control `name` (field not present in form submission payload).
- Missing input `type` and button `type`.
- Showing validation messages without matching invalid semantics.
- Using grouped checkboxes/radios without proper group legend/structure.
- Not forwarding refs in RHF/TanStack integration, which breaks focus-on-error behavior.

## Useful particle references

- `p-form-1` (basic integration)
- `p-form-2` (zod usage)
- `p-field-18` (complete form with every control type)

## Further reading

- Base UI Forms handbook: `https://base-ui.com/react/handbook/forms.md`

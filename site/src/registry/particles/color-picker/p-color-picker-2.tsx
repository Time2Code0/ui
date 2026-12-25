import { ColorPicker } from "@/registry/ui/color-picker";
import { Field, FieldDescription, FieldLabel } from "@/registry/ui/field";

export function Particle() {
  return (
    <div className="w-full max-w-xs">
      <Field>
        <FieldLabel htmlFor="accent-color" id="accent-color-label">
          Accent color
        </FieldLabel>
        <ColorPicker
          aria-describedby="accent-color-description"
          aria-labelledby="accent-color-label"
          defaultValue="#0ea5e9"
          id="accent-color"
        />
        <FieldDescription id="accent-color-description">
          Used for links, focus rings and primary buttons.
        </FieldDescription>
      </Field>
    </div>
  );
}

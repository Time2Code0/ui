import { Field, FieldLabel } from "@/registry/ui/field";
import { Slider, SliderValue } from "@/registry/ui/slider";

export function Particle() {
  return (
    <Field>
      <Slider defaultValue={50}>
        <div className="mb-2 flex items-center justify-between gap-1">
          {/* oxlint-disable-next-line outtrue/layout-only-classname, shadcn/no-restyle -- the label lines up with the value next to it */}
          <FieldLabel className="text-sm font-medium">Opacity</FieldLabel>
          <SliderValue />
        </div>
      </Slider>
    </Field>
  );
}

import { Checkbox } from "@/registry/ui/checkbox";
import { Label } from "@/registry/ui/label";

export function Particle() {
  return (
    <Label variant="card" className="items-start">
      <Checkbox defaultChecked />
      <div className="flex flex-col gap-1">
        <p>Enable notifications</p>
        <p className="text-xs text-pretty text-foreground-muted">
          You can enable or disable notifications at any time.
        </p>
      </div>
    </Label>
  );
}

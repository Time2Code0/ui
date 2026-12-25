import { useId } from "react";

import { Label } from "@/registry/ui/label";
import { Switch } from "@/registry/ui/switch";

export function Particle() {
  const id = useId();

  return (
    <Label variant="card" htmlFor={id}>
      <div className="flex flex-col gap-1">
        <p>Enable notifications</p>
        <p className="text-xs text-pretty text-foreground-muted">
          You can enable or disable notifications at any time.
        </p>
      </div>
      <Switch
        className="ms-4 [--thumb-size:--spacing(4)] sm:[--thumb-size:--spacing(3)]"
        defaultChecked
        id={id}
      />
    </Label>
  );
}

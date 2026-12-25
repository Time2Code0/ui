import { useId } from "react";

import { Label } from "@/registry/ui/label";
import { Switch } from "@/registry/ui/switch";

export function Particle() {
  const id = useId();

  return (
    <div className="flex items-start gap-2">
      <Switch defaultChecked id={id} />
      <div className="flex flex-col gap-1">
        <Label htmlFor={id}>Marketing emails</Label>
        <p className="text-xs text-pretty text-foreground-muted">
          By enabling marketing emails, you agree to receive emails.
        </p>
      </div>
    </div>
  );
}

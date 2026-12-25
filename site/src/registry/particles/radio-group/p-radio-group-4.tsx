import { Label } from "@/registry/ui/label";
import { Radio, RadioGroup } from "@/registry/ui/radio-group";

export function Particle() {
  return (
    <RadioGroup aria-label="Notification method" defaultValue="r-1">
      <Label variant="card" className="items-start">
        <Radio value="r-1" />
        <div className="flex flex-col gap-1">
          <p>Email</p>
          <p className="text-xs text-pretty text-foreground-muted">
            Receive notifications via email.
          </p>
        </div>
      </Label>
      <Label variant="card" className="items-start">
        <Radio value="r-2" />
        <div className="flex flex-col gap-1">
          <p>SMS</p>
          <p className="text-xs text-pretty text-foreground-muted">
            Receive notifications via text message.
          </p>
        </div>
      </Label>
    </RadioGroup>
  );
}

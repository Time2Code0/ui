import { Button } from "@/registry/ui/button";

export function Particle() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button radius="full">Full</Button>
      <Button radius="default">Default</Button>
      <Button radius="none">None</Button>
    </div>
  );
}

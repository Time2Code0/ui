import { Badge } from "@/registry/ui/badge";

export function Particle() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge radius="full">Full</Badge>
      <Badge radius="default">Default</Badge>
      <Badge radius="none">None</Badge>
    </div>
  );
}

import { Slider } from "@/registry/ui/slider";

export function Particle() {
  return (
    <div>
      <Slider
        aria-label="Storage size in GB"
        defaultValue={15}
        max={35}
        min={5}
      />
      <ul
        aria-label="Storage size reference values"
        className="mt-4 flex w-full items-center justify-between gap-1 text-xs font-medium text-foreground-muted"
      >
        <li>5 GB</li>
        <li>20 GB</li>
        <li>35 GB</li>
      </ul>
    </div>
  );
}

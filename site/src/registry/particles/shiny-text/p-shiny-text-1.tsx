import { ShinyText } from "@/registry/marketing/shiny-text";

export function Particle() {
  return (
    <div className="flex flex-col items-center gap-4 text-lg font-medium">
      <ShinyText>✨ Introducing our new design system</ShinyText>
      <ShinyText onlyOnHover>Hover me to shine</ShinyText>
    </div>
  );
}

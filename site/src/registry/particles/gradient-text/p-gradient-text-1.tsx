import { GradientText } from "@/registry/marketing/gradient-text";

export function Particle() {
  return (
    <div className="flex flex-col items-center gap-4 text-5xl font-semibold tracking-tight">
      <GradientText>Gradient Text</GradientText>
      <GradientText animate>Animated</GradientText>
    </div>
  );
}

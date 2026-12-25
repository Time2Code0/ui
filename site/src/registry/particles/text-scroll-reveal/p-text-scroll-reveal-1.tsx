import { TextScrollReveal } from "@/registry/marketing/text-scroll-reveal";

export function Particle() {
  return (
    <TextScrollReveal
      className="h-[150vh] max-w-xl text-3xl font-semibold tracking-tight"
      text="Scroll down the page and watch each word light up one after another as you read along."
    />
  );
}

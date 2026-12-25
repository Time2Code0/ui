import { TextMarker } from "@/registry/marketing/text-marker";

export function Particle() {
  return (
    <p className="max-w-md text-center text-3xl font-semibold tracking-tight text-pretty">
      Components that are <TextMarker>easy to use</TextMarker> and fun to build
      with.
    </p>
  );
}

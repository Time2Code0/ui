import { Typewriter } from "@/registry/marketing/typewriter";

export function Particle() {
  return (
    <div className="text-3xl font-semibold">
      Build{" "}
      <Typewriter
        className="text-primary"
        text={["websites", "dashboards", "design systems"]}
      />
    </div>
  );
}

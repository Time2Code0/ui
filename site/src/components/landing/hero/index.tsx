import { Dot } from "@/registry/marketing/pattern";
import { buttonVariants } from "@/registry/ui/button";
import { Link } from "@/registry/ui/link";

import { AgentPrompt } from "./agent-prompt";
import { Showcase } from "./showcase";

export function Hero() {
  return (
    <section className="relative z-10 overflow-x-clip">
      <Dot
        aria-hidden="true"
        className="[mask-image:linear-gradient(to_bottom,black,transparent_32rem)] fill-foreground/[0.09]"
        height={14}
        width={14}
      />

      <div className="relative grid gap-8 px-4 py-8 sm:px-8 md:py-12 lg:py-16 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-end xl:gap-10">
        <div className="flex max-w-2xl flex-col items-start gap-2 fill-mode-both motion-safe:animate-in motion-safe:duration-700 motion-safe:fade-in motion-safe:slide-in-from-bottom-2 xl:gap-4">
          <h1
            className="text-4xl leading-display font-medium tracking-display text-balance lg:text-5xl"
            id="hero-title"
          >
            A component library built for humans and agents.
          </h1>
          <p className="text-pretty text-foreground-muted lg:text-lg">
            Shadcn-compatible components, blocks, and particles build with Base
            UI and Tailwind CSS. Copy what you need, make it yours.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Link
              className={buttonVariants({ size: "lg" })}
              href="/docs/get-started"
            >
              Get started
            </Link>
            <Link
              className={buttonVariants({ size: "lg", variant: "outline" })}
              href="/particles"
            >
              Browse particles
            </Link>
          </div>
        </div>

        <AgentPrompt className="fill-mode-both motion-safe:animate-in motion-safe:delay-100 motion-safe:duration-700 motion-safe:fade-in motion-safe:slide-in-from-bottom-2 xl:w-120" />
      </div>

      <div className="relative fill-mode-both motion-safe:animate-in motion-safe:delay-200 motion-safe:duration-1000 motion-safe:fade-in">
        <Showcase />
      </div>
    </section>
  );
}

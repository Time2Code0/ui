import { cn } from "cn";

import { Line } from "@/registry/marketing/pattern";
import { Avatar, AvatarFallback, AvatarImage } from "@/registry/ui/avatar";

import {
  ClaudeIcon,
  CursorIcon,
  GeminiIcon,
  OpenAIIcon,
  ReactIcon,
  TailwindIcon,
  TypeScriptIcon,
  VerifiedIcon,
  VSCodeIcon,
  WindsurfIcon,
} from "../brand-icons";

const features = [
  {
    description:
      "React, TypeScript, Tailwind CSS with CVA, and shadcn-style composition and APIs. Your AI will love it.",
    icons: [
      { icon: ReactIcon, name: "React" },
      { icon: TypeScriptIcon, name: "TypeScript" },
      { icon: TailwindIcon, name: "Tailwind CSS" },
    ],
    label: "Works with",
    title: "Perfect AI stack",
  },
  {
    description: (
      <>
        Every docs page is indexed in{" "}
        <code className="font-mono text-code text-foreground">llms.txt</code>,
        so LLMs understand your components and design system styles at inference
        time.
      </>
    ),
    icons: [
      { icon: ClaudeIcon, name: "Claude" },
      { icon: OpenAIIcon, name: "ChatGPT" },
      { icon: GeminiIcon, name: "Gemini" },
    ],
    label: "Read by",
    title: "Power up your AI agent",
  },
  {
    description:
      "AI-powered component generation with a local agent, drawing on the full time2code/ui library.",
    icons: [
      { icon: CursorIcon, name: "Cursor" },
      { icon: WindsurfIcon, name: "Windsurf" },
      { icon: VSCodeIcon, name: "VS Code" },
    ],
    label: "Runs in",
    title: "MCP server",
  },
];

export function AiReady() {
  return (
    <section
      className={cn(
        "relative scroll-mt-16 border-t",
        "before:absolute before:-inset-s-corner-inset before:-top-corner before:z-10 before:size-1.5 before:bg-background-muted before:ring-1 before:ring-border-solid max-md:before:hidden",
        "after:absolute after:-inset-e-corner-inset after:-top-corner after:z-10 after:size-1.5 after:bg-background-muted after:ring-1 after:ring-border-solid max-md:after:hidden"
      )}
      id="ai"
    >
      <div className="grid lg:grid-cols-3">
        <div className="px-4 py-10 sm:px-8 lg:col-span-2">
          <h2
            className="text-4xl leading-display font-medium tracking-display text-balance lg:text-5xl"
            id="ai-title"
          >
            Ready for AI ✨
          </h2>
          <div className="mt-4 flex max-w-xl flex-col gap-3 text-lg leading-snug text-pretty text-foreground-muted">
            <p>
              Our mission is to provide a top-quality React component dataset
              for the AI tool of your choice.
            </p>
            <p>
              The components are simple to use and accessible to everyone,
              whether you’re a non-technical founder, a designer or a developer
              of any skill level.
            </p>
          </div>
        </div>

        <figure className="me-px flex flex-col gap-4 bg-background-muted px-4 py-8 max-lg:ms-px max-lg:border-t sm:px-8 lg:border-s lg:py-10">
          <figcaption className="flex items-center gap-3">
            <Avatar className="[--avatar-size:--spacing(10)]">
              <AvatarImage alt="" src="https://github.com/shadcn.png" />
              <AvatarFallback>SC</AvatarFallback>
            </Avatar>
            <span className="flex flex-col text-sm">
              <span className="flex items-center gap-1 font-semibold">
                shadcn
                <VerifiedIcon className="size-4" />
                <span className="sr-only">(verified)</span>
              </span>
              <span className="text-foreground-muted">@shadcn</span>
            </span>
          </figcaption>
          <blockquote className="flex flex-col gap-3 leading-snug text-pretty text-foreground-muted">
            <p>
              shadcn/ui turns 2! 🎉 What started as a side project has grown
              into a new standard for writing and distributing code—and now the
              go-to component library for AI.
            </p>
            <p>
              To the community improving and supporting it every day, thank you.
            </p>
          </blockquote>
        </figure>
      </div>

      <div className="grid border-t lg:grid-cols-3">
        {features.map((feature) => (
          <div
            className="flex flex-col max-lg:not-first:border-t lg:not-first:border-s"
            key={feature.title}
          >
            <div className="px-4 py-10 sm:px-8">
              <h3 className="flex items-center gap-2 text-2xl font-medium tracking-heading">
                {feature.title}
              </h3>
              <p className="mt-3 max-w-xl leading-snug text-pretty text-foreground-muted">
                {feature.description}
              </p>
            </div>

            <div className="relative mt-auto border-t ps-4 sm:ps-8">
              <Line />
              <ul aria-label={feature.label} className="relative flex">
                {feature.icons.map(({ icon: BrandIcon, name }) => (
                  <li
                    className="flex size-16 items-center justify-center border-e bg-background first:border-s"
                    key={name}
                    title={name}
                  >
                    <BrandIcon className="size-8" />
                    <span className="sr-only">{name}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

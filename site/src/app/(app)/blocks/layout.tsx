import { Suspense } from "react";

import { cn } from "cn";

import { blockNavItems } from "@/lib/blocks";

import { BlocksNav } from "./blocks-nav";

export default function Layout({ children }: LayoutProps<"/blocks">) {
  return (
    <main>
      <div
        className={cn(
          "relative border-b px-4 py-8 sm:px-6 md:py-12 lg:py-16",
          "before:absolute before:-inset-s-corner-inset before:-bottom-corner before:z-10 before:size-1.5 before:bg-background-muted before:ring-1 before:ring-border-solid max-md:before:hidden",
          "after:absolute after:-inset-e-corner-inset after:-bottom-corner after:z-10 after:size-1.5 after:bg-background-muted after:ring-1 after:ring-border-solid max-md:after:hidden"
        )}
      >
        <h1 className="text-4xl leading-display font-medium tracking-display text-balance lg:text-5xl">
          Blocks
        </h1>
        <p className="mt-3 max-w-2xl text-pretty text-foreground-muted lg:text-lg">
          Ready-made pages and sections built from time2code/ui components.
          Preview them at any screen size, read the source and add them to your
          project with a single command.
        </p>

        <Suspense>
          <BlocksNav items={blockNavItems} />
        </Suspense>
      </div>

      {children}
    </main>
  );
}

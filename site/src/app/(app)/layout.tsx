import { Suspense } from "react";

import { cn } from "cn";
import { NextProvider } from "fumadocs-core/framework/next";

import { ColorThemeProvider } from "@/components/color-theme-provider";
import { ColorThemeSelector } from "@/components/color-theme-selector";
import { Cmdk } from "@/components/layout/cmdk";
import { GitHubLink } from "@/components/layout/github-link";
import { MainNav } from "@/components/layout/main-nav";
import { MobileNav } from "@/components/layout/mobile-nav";
import { ToggleThemeButton } from "@/components/layout/toggle-theme-button";
import { siteConfig } from "@/lib/config";
import { source } from "@/lib/source";
import { Link } from "@/registry/ui/link";
import { Separator } from "@/registry/ui/separator";

export default function Layout({ children }: LayoutProps<"/">) {
  return (
    <NextProvider>
      <ColorThemeProvider>
        <div className="pointer-events-none fixed inset-y-0 left-1/2 hidden w-full max-w-360 -translate-x-1/2 md:block">
          <div className="absolute inset-x-4 inset-y-0 border-x lg:inset-x-6" />
        </div>

        <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-sm">
          <div className="mx-auto w-full max-w-360 md:px-4 lg:px-6">
            <div
              className={cn(
                "relative flex h-16 items-center justify-between gap-2 border-x px-4 sm:px-6",
                "before:absolute before:-inset-s-corner before:-bottom-0.75 before:size-1.5 before:bg-background-muted before:ring-1 before:ring-border-solid max-md:before:hidden",
                "after:absolute after:-inset-e-corner after:-bottom-0.75 after:size-1.5 after:bg-background-muted after:ring-1 after:ring-border-solid max-md:after:hidden"
              )}
            >
              <div className="flex items-center gap-2">
                <Link href="https://time2code.dev">
                  <div className="size-8 rounded-lg bg-logo" />
                </Link>

                <svg
                  aria-hidden="true"
                  className="size-5 text-foreground/10"
                  strokeLinejoin="round"
                  viewBox="0 0 16 16"
                >
                  <title>Slash</title>
                  <path
                    clipRule="evenodd"
                    d="M4.01526 15.3939L4.3107 14.7046L10.3107 0.704556L10.6061 0.0151978L11.9849 0.606077L11.6894 1.29544L5.68942 15.2954L5.39398 15.9848L4.01526 15.3939Z"
                    fill="currentColor"
                    fillRule="evenodd"
                  />
                </svg>

                <Link
                  className="font-redaction text-xl uppercase select-none"
                  href="/"
                >
                  UI
                </Link>
              </div>

              <div className="flex items-center gap-2">
                <Suspense>
                  <MainNav navItems={siteConfig.navItems} />
                </Suspense>

                <Cmdk navItems={siteConfig.navItems} tree={source.pageTree} />

                <Separator
                  className="h-4 max-md:hidden"
                  orientation="vertical"
                />

                <GitHubLink />

                <ColorThemeSelector />

                <ToggleThemeButton />

                <MobileNav
                  className="lg:hidden"
                  items={siteConfig.navItems}
                  tree={source.pageTree}
                />
              </div>
            </div>
          </div>
        </header>

        <div className="mx-auto w-full max-w-360 flex-1 md:px-4 lg:px-6">
          {children}
        </div>

        <footer className="border-t">
          <div className="mx-auto w-full max-w-360 md:px-4 lg:px-6">
            <div
              className={cn(
                "relative flex h-12 items-center justify-center",
                "before:absolute before:-inset-s-0.5 before:-top-0.75 before:size-1.5 before:bg-background-muted before:ring-1 before:ring-border-solid max-md:before:hidden",
                "after:absolute after:-inset-e-0.75 after:-top-0.75 after:size-1.5 after:bg-background-muted after:ring-1 after:ring-border-solid max-md:after:hidden"
              )}
            >
              <p className="text-sm text-pretty text-foreground-muted">
                Made by{" "}
                <Link
                  className="underline underline-offset-2 transition-colors hover:text-foreground"
                  href={siteConfig.author.url}
                >
                  Time2Code
                </Link>{" "}
                ·{" "}
                <Link
                  className="underline underline-offset-2 transition-colors hover:text-foreground"
                  href={`${siteConfig.socials.github}/blob/main/LICENSE.md`}
                >
                  MIT License
                </Link>
              </p>
            </div>
          </div>
        </footer>
      </ColorThemeProvider>
    </NextProvider>
  );
}

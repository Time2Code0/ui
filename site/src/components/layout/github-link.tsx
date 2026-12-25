import { Suspense } from "react";
import { cacheLife } from "next/cache";

import { GithubIcon } from "@hugeicons/core-free-icons";

import { siteConfig } from "@/lib/config";
import { isNumber, isObject } from "@/lib/type-guards";
import { buttonVariants } from "@/registry/ui/button";
import { Icon } from "@/registry/ui/icon";
import { Link } from "@/registry/ui/link";
import { Skeleton } from "@/registry/ui/skeleton";

function isRepository(value: unknown): value is { stargazers_count: number } {
  return (
    isObject(value) &&
    "stargazers_count" in value &&
    isNumber(value.stargazers_count)
  );
}

async function getStarsCount() {
  "use cache";
  cacheLife("days");

  try {
    const res = await fetch("https://api.github.com/repos/time2code0/ui");

    if (!res.ok) {
      throw new Error(`GitHub API error: ${res.status}`);
    }

    const repository: unknown = await res.json();

    if (!isRepository(repository)) {
      throw new Error("Invalid stars count");
    }

    return repository.stargazers_count;
  } catch {
    return null;
  }
}

async function StarsCount() {
  const starsCount = await getStarsCount();

  if (starsCount === null) {
    return null;
  }

  return starsCount >= 1000
    ? `${(starsCount / 1000).toFixed(1)}k`
    : starsCount.toLocaleString();
}

export function GitHubLink() {
  return (
    <Link
      className={buttonVariants({ variant: "ghost" })}
      href={siteConfig.socials.github}
    >
      <Icon icon={GithubIcon} />
      <span className="text-xs text-foreground-muted tabular-nums empty:hidden max-sm:sr-only">
        {/* oxlint-disable-next-line outtrue/no-raw-values -- the width of the star count, so the header doesn't shift when it loads */}
        <Suspense fallback={<Skeleton className="h-4 w-[25.5px]" />}>
          <StarsCount />
        </Suspense>
      </span>
    </Link>
  );
}

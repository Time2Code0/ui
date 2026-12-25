import { Suspense } from "react";

import { createMetadata } from "@/lib/metadata";
import { particleCategories, particleSearchItems } from "@/lib/particles";
import { isString } from "@/lib/type-guards";

import { ParticlesDisplay } from "./particles-display";
import { ParticlesSearch } from "./particles-search";

const description =
  "Discover countless ready-to-use particles, the building blocks of your design system. Filter by one or more components or tags to find the perfect fit for your project.";

export const metadata = createMetadata({
  description,
  openGraph: { url: "/particles" },
  title: "Browse Particles",
});

async function ParticlesDisplayServer({
  searchParams,
}: Pick<PageProps<"/particles">, "searchParams">) {
  const { tags } = await searchParams;

  const categories =
    (isString(tags) ? tags : tags?.join(","))?.split(",").filter(Boolean) ?? [];

  const validCategories = categories.filter((category) =>
    particleCategories.includes(category)
  );

  const invalidCategories = categories.filter(
    (category) => !particleCategories.includes(category)
  );

  if (invalidCategories.length > 0) {
    return (
      <p className="pb-12 text-center text-pretty text-foreground-muted">
        No particles found for the selected filters
      </p>
    );
  }

  if (validCategories.length === 0) {
    return null;
  }

  return <ParticlesDisplay selectedCategories={validCategories} />;
}

export default function Page({ searchParams }: PageProps<"/particles">) {
  return (
    <main className="px-4 sm:px-6">
      <div className="mx-auto max-w-2xl pt-16 pb-8 text-center md:pt-20">
        <h1 className="text-3xl font-semibold xl:text-4xl">Browse Particles</h1>
        <p className="mt-3 text-lg text-balance text-foreground-muted">
          {description}
        </p>
      </div>

      <div className="mx-auto mb-8 max-w-2xl md:mb-12 lg:mb-16">
        <Suspense>
          <ParticlesSearch categories={particleSearchItems} />
        </Suspense>
      </div>

      <Suspense>
        <ParticlesDisplayServer searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

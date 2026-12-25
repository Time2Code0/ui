import "server-only";
import { cacheLife } from "next/cache";

import { loadRegistry, loadRegistryItem } from "@shadcn/registry";

function calculateRelevanceWeight(
  particle: Awaited<ReturnType<typeof loadRegistry>>["items"][number],
  searchTerms: string[]
) {
  let weight = 0;

  for (const term of searchTerms) {
    const normalizedTerm = term.replaceAll(/\s+/gu, "-");

    if (particle.name.startsWith(`p-${normalizedTerm}-`)) {
      weight += 30;
    }

    const categories = particle.categories ?? [];

    if (categories[0] === term) {
      weight += 10;
    }
  }

  return weight;
}

export async function getParticles(selectedCategories: string[]) {
  "use cache";
  cacheLife("max");

  const registry = await loadRegistry();

  const particles = registry.items.filter(
    (particle) =>
      particle.type === "registry:block" && particle.name.startsWith("p-")
  );

  const filteredParticles = particles
    .filter((particle) => {
      const categories = particle.categories ?? [];

      return selectedCategories.some((value) => categories.includes(value));
    })
    .toSorted((a, b) => {
      const weightA = calculateRelevanceWeight(a, selectedCategories);
      const weightB = calculateRelevanceWeight(b, selectedCategories);

      return weightB - weightA;
    });

  return filteredParticles;
}

const REGISTRY_ALIASES = [
  ["@/registry/charts/", "@/components/charts/"],
  ["@/registry/hooks/", "@/hooks/"],
  ["@/registry/lib/", "@/lib/"],
  ["@/registry/marketing/", "@/components/marketing/"],
  ["@/registry/ui/", "@/components/ui/"],
] as const;

function fixImport(content: string) {
  let fixed = content;

  for (const [alias, installed] of REGISTRY_ALIASES) {
    fixed = fixed.replaceAll(alias, installed);
  }

  return fixed;
}

export async function getRegistryItem(name: string) {
  "use cache";
  cacheLife("max");

  const item = await loadRegistryItem(name);

  return {
    ...item,
    files: item.files?.map((file) => ({
      ...file,
      content:
        file.content !== undefined && file.content !== ""
          ? fixImport(file.content)
          : undefined,
    })),
  };
}

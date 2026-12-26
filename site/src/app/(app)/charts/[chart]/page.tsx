import { Suspense } from "react";
import { notFound } from "next/navigation";

import { getChartParticles } from "@/lib/chart-particles";
import { createMetadata } from "@/lib/metadata";

import {
  chartTypes,
  getChartParticleCategory,
  isChartSlug,
} from "../chart-types";
import { ChartGallerySidebar } from "./_components/chart-gallery-sidebar";
import {
  ChartParticleCard,
  ChartParticleCardSkeleton,
} from "./_components/chart-particle-card";

const titleSeparatorPattern = /\s+[-–—]\s+/u;

function chartGalleryAnchorLabel(title: string) {
  const parts = title.split(titleSeparatorPattern);
  const label = parts.length > 1 ? parts.slice(1).join(" – ") : title;

  return label.charAt(0).toUpperCase() + label.slice(1);
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replaceAll("&", " and ")
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-+|-+$/gu, "");
}

function createChartGalleryAnchorIds(titles: string[]) {
  const seen = new Map<string, number>();

  return titles.map((title) => {
    const base = slugify(chartGalleryAnchorLabel(title)) || "chart";
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);

    return count === 1 ? base : `${base}-${count}`;
  });
}

async function ChartPageImp({
  params,
}: {
  params: PageProps<"/charts/[chart]">["params"];
}) {
  const { chart: chartSlug } = await params;

  if (!isChartSlug(chartSlug)) {
    notFound();
  }

  const particles = getChartParticles(getChartParticleCategory(chartSlug));
  const chart = chartTypes.find((type) => type.slug === chartSlug);
  const notice = chart && "notice" in chart ? chart.notice : undefined;

  const anchorIds = createChartGalleryAnchorIds(
    particles.map((particle) => particle.title)
  );

  const anchors = particles.map((particle, index) => ({
    featured: particle.meta?.hero === true,
    id: anchorIds[index] ?? particle.name,
    label: chartGalleryAnchorLabel(particle.title),
  }));

  return (
    <section className="relative w-full px-4 py-12 sm:px-6">
      <div className="grid w-full grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,4fr)] lg:gap-10">
        <ChartGallerySidebar anchors={anchors} />

        <div className="flex min-w-0 flex-col gap-6 lg:gap-8">
          {notice ? (
            // oxlint-disable-next-line outtrue/text-contrast -- the library's muted text color
            <div className="rounded-xl border bg-background px-4 py-3 text-sm text-foreground-muted shadow-xs/5">
              {notice}
            </div>
          ) : null}

          {particles.map((particle, index) => (
            <Suspense
              fallback={<ChartParticleCardSkeleton />}
              key={particle.name}
            >
              <ChartParticleCard
                anchorId={anchorIds[index]}
                name={particle.name}
              />
            </Suspense>
          ))}
        </div>
      </div>
    </section>
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/charts/[chart]">) {
  const { chart: chartSlug } = await params;
  const chart = chartTypes.find((type) => type.slug === chartSlug);

  if (!chart) {
    notFound();
  }

  return createMetadata({
    description: `${chart.label} examples built with time2code/ui, ready to add to your project.`,
    openGraph: { url: `/charts/${chart.slug}` },
    title: `${chart.label} Examples`,
  });
}

export default function ChartPage({ params }: PageProps<"/charts/[chart]">) {
  return (
    <Suspense>
      <ChartPageImp params={params} />
    </Suspense>
  );
}

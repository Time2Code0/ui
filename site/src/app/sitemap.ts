import type { MetadataRoute } from "next";

import { blockNavItems } from "@/lib/blocks";
import { source } from "@/lib/source";
import { baseUrl } from "@/lib/utils";

import { chartTypes } from "./(app)/charts/chart-types";

export default function sitemap() {
  const paths = [
    "/particles",
    ...source.getPages().map((page) => page.url),
    ...blockNavItems.map((item) => item.href),
    ...chartTypes.map((chart) => `/charts/${chart.slug}`),
  ];

  return [
    { priority: 1, url: baseUrl },
    ...paths.map((path) => ({ url: `${baseUrl}${path}` })),
  ] satisfies MetadataRoute.Sitemap;
}

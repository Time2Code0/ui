import type { MetadataRoute } from "next";

import { baseUrl } from "@/lib/utils";

export default function sitemap() {
  return [
    {
      changeFrequency: "yearly",
      lastModified: new Date(),
      priority: 1,
      url: baseUrl,
    },
  ] satisfies MetadataRoute.Sitemap;
}

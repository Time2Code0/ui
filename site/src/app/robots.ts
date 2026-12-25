import type { MetadataRoute } from "next";

import { baseUrl } from "@/lib/utils";

export default function robots() {
  return {
    host: baseUrl,
    rules: {
      allow: "/",
      disallow: "/api/",
      userAgent: "*",
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  } satisfies MetadataRoute.Robots;
}

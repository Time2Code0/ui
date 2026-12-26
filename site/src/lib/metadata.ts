import type { Metadata } from "next";

import { siteConfig } from "@/lib/config";
import { baseUrl } from "@/lib/utils";

const image = {
  alt: siteConfig.name,
  height: 1260,
  url: "/images/og.png",
  width: 2400,
};

/**
 * `openGraph.url` is also the canonical URL. Pages that don't set it have no
 * canonical, so they never point search engines at another page.
 */
export function createMetadata(override: Metadata) {
  return {
    ...override,
    alternates: {
      canonical: override.openGraph?.url,
      ...override.alternates,
    },
    openGraph: {
      description: override.description ?? siteConfig.description,
      images: image,
      locale: "en_US",
      siteName: siteConfig.name,
      title: override.title ?? siteConfig.title,
      type: "website",
      url: baseUrl,
      ...override.openGraph,
    },
    twitter: {
      card: "summary_large_image",
      creator: "@time2code",
      description: override.description ?? siteConfig.description,
      images: image,
      title: override.title ?? siteConfig.title,
      ...override.twitter,
    },
  };
}

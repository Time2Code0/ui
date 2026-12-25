import type { Metadata } from "next";

import { siteConfig } from "@/lib/config";
import { baseUrl } from "@/lib/utils";

/** The component mosaic of the 404 page with the name in its center. */
const image = {
  alt: siteConfig.name,
  height: 1260,
  url: "/images/og.png",
  width: 2400,
};

export function createMetadata(override: Metadata): Metadata {
  return {
    ...override,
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

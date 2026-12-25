import type { Metadata } from "next";

import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Page not found",
};

/**
 * Turbopack otherwise renders the root not-found inside this group's layout. Throwing again passes
 * it up to `app/not-found.tsx`, without the header and footer.
 */
export default function NotFound() {
  notFound();
}

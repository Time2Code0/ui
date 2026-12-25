import type { Metadata } from "next";

import { notFound } from "next/navigation";

// Next.js takes the title from this file, even though app/not-found.tsx renders the page.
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

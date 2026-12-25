import type { Metadata } from "next";

import { Mosaic } from "@/components/not-found/mosaic";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return <Mosaic />;
}

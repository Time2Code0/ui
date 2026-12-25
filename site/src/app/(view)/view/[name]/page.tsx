import { notFound } from "next/navigation";

import { blockNames } from "@/lib/blocks";
import { createMetadata } from "@/lib/metadata";
import { getRegistryItem } from "@/lib/registry";
import { renderRegistryItem } from "@/lib/registry-component";

export const instant = false;

export function generateStaticParams() {
  return blockNames.map((name) => ({ name }));
}

export async function generateMetadata({ params }: PageProps<"/view/[name]">) {
  const { name } = await params;
  const item = await getRegistryItem(name);

  return createMetadata({
    description: item.description,
    robots: { follow: false, index: false },
    title: item.title,
  });
}

export default async function Page({ params }: PageProps<"/view/[name]">) {
  const { name } = await params;
  const block = renderRegistryItem(name);

  if (block === null) {
    notFound();
  }

  return block;
}

import type * as PageTree from "fumadocs-core/page-tree";

import { Suspense } from "react";

import { cn } from "cn";
import { NextProvider } from "fumadocs-core/framework/next";

import { getComponentThumbnail } from "@/components/thumbnails";
import { getLayoutTabs } from "@/lib/docs-tree";
import { getRegistryItem } from "@/lib/registry";
import { getMetaText, renderRegistryItem } from "@/lib/registry-component";
import { source } from "@/lib/source";
import { Spinner } from "@/registry/ui/loading";
import { SidebarInset, SidebarProvider } from "@/registry/ui/sidebar";

import { DocsSidebar } from "./docs-sidebar";
import { DemoFit } from "./layout.client";

function DisplayPreview({
  item,
  children,
}: {
  item: PageTree.Item;
  children: React.ReactNode;
}) {
  const hasDescription = Boolean(item.description);

  return (
    <div className="flex flex-col gap-2">
      <div
        aria-hidden="true"
        className="pointer-events-none relative flex h-44 items-center justify-center overflow-hidden rounded-sm border bg-background"
        inert
      >
        {children}
      </div>

      <div className="flex flex-col gap-0.5 px-1.5 pb-1">
        <p className="text-sm font-medium">{item.name}</p>
        {hasDescription ? (
          <p className="text-xs text-pretty text-foreground-muted">
            {item.description}
          </p>
        ) : null}
      </div>
    </div>
  );
}

async function getPreviews(
  nodes: PageTree.Node[]
): Promise<Map<string, React.ReactNode>> {
  const nodeResults = await Promise.all(
    nodes.map(async (node) => {
      const result = new Map<string, React.ReactNode>();

      if (node.type === "separator") {
        return result;
      }

      if (node.type === "folder") {
        return await getPreviews(node.children);
      }

      const slug = node.url.split("/").pop();
      const name = `p-${slug}-1`;
      const preview = renderRegistryItem(name);
      const thumbnail = getComponentThumbnail(slug ?? "");

      if (preview === null && thumbnail === undefined) {
        return result;
      }

      let metaClassName = "";

      if (preview !== null) {
        const registryItem = await getRegistryItem(name);

        metaClassName = getMetaText(registryItem.meta, "className") ?? "";
      }

      result.set(
        node.url,
        <DisplayPreview item={node} key={node.$id}>
          <Suspense
            fallback={<Spinner className="size-4 text-foreground-muted" />}
          >
            {preview === null ? (
              thumbnail
            ) : (
              <DemoFit
                className={cn(
                  node.url.startsWith("/docs/charts/") && "w-full",
                  metaClassName
                )}
              >
                {preview}
              </DemoFit>
            )}
          </Suspense>
        </DisplayPreview>
      );

      return result;
    })
  );

  const result = new Map<string, React.ReactNode>();

  for (const nodeResult of nodeResults) {
    for (const [key, value] of nodeResult) {
      result.set(key, value);
    }
  }

  return result;
}

export default async function Layout({ children }: LayoutProps<"/docs">) {
  "use cache";
  const tabs = getLayoutTabs(source.pageTree);
  const previews = await getPreviews(source.pageTree.children);

  return (
    <NextProvider>
      <SidebarProvider>
        <DocsSidebar previews={previews} tabs={tabs} tree={source.pageTree} />
        {/* oxlint-disable-next-line shadcn/no-restyle, outtrue/layout-only-classname -- the decorative page outlines sit behind the content */}
        <SidebarInset className="min-w-0 bg-transparent">
          {children}
        </SidebarInset>
      </SidebarProvider>
    </NextProvider>
  );
}

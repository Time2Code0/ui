"use client";

import type * as PageTree from "fumadocs-core/page-tree";
import type { LayoutTab } from "@/lib/docs-tree";
import type { source } from "@/lib/source";

import { useRef, useState } from "react";
import { usePathname } from "next/navigation";

import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { cn } from "cn";
import { searchPath } from "fumadocs-core/breadcrumb";
import { flattenTree } from "fumadocs-core/page-tree";

import { useActiveIndicator } from "@/hooks/use-active-indicator";
import { groupsOf, isLayoutTabActive } from "@/lib/docs-tree";
import { Badge } from "@/registry/ui/badge";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/registry/ui/collapsible";
import { Icon } from "@/registry/ui/icon";
import { Link } from "@/registry/ui/link";
import {
  PreviewCard,
  PreviewCardCreateHandle,
  PreviewCardPopup,
  PreviewCardTrigger,
} from "@/registry/ui/preview-card";
import { Separator } from "@/registry/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/registry/ui/sidebar";

const previewCardHandle = PreviewCardCreateHandle<PageTree.Item>();

function renderLink(
  page: PageTree.Item,
  previews: Map<string, React.ReactNode>
) {
  const link = <Link href={page.url} />;

  if (previews.has(page.url)) {
    return (
      <PreviewCardTrigger
        handle={previewCardHandle}
        payload={page}
        render={link}
      />
    );
  }

  return link;
}

function FolderEntry({
  folder,
  pathname,
  previews,
}: {
  folder: PageTree.Folder;
  pathname: string;
  previews: Map<string, React.ReactNode>;
}) {
  const pages = flattenTree(folder.children);
  const holdsPage = pages.some((page) => page.url === pathname);

  const [open, setOpen] = useState(holdsPage);

  const [seen, setSeen] = useState(pathname);

  if (seen !== pathname) {
    setSeen(pathname);

    if (holdsPage) {
      setOpen(true);
    }
  }

  return (
    <SidebarMenuItem>
      <Collapsible onOpenChange={setOpen} open={open}>
        <CollapsibleTrigger
          render={
            // oxlint-disable-next-line outtrue/layout-only-classname, shadcn/no-restyle -- the shared indicator marks the active page, so the items have no fill of their own
            <SidebarMenuButton className="group/folder h-auto min-h-8 gap-2 py-1.5 ps-3.5 text-foreground-muted hover:bg-transparent active:bg-transparent data-[active=true]:bg-transparent" />
          }
        >
          <span className="flex-1 truncate">{folder.name}</span>
          <Icon
            className="size-3.5 transition-transform duration-200 group-aria-expanded/folder:rotate-90 motion-reduce:transition-none"
            icon={ArrowRight01Icon}
          />
        </CollapsibleTrigger>

        <CollapsiblePanel>
          <SidebarMenuSub className="me-0 gap-0.5 pe-0">
            {pages.map((page) => (
              <SidebarMenuSubItem key={page.url}>
                <SidebarMenuSubButton
                  // oxlint-disable-next-line outtrue/layout-only-classname, shadcn/no-restyle -- the shared indicator marks the active page, so the items have no fill of their own
                  className="h-auto min-h-7 py-1 text-foreground-muted hover:bg-transparent active:bg-transparent data-[active=true]:bg-transparent data-[active=true]:font-medium sm:h-auto"
                  isActive={page.url === pathname}
                  render={renderLink(page, previews)}
                >
                  <span>{page.name}</span>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsiblePanel>
      </Collapsible>
    </SidebarMenuItem>
  );
}

function isRootFolder(node: PageTree.Node): node is PageTree.Folder {
  return node.type === "folder" && node.root === true;
}

export function DocsSidebar({
  tree,
  tabs,
  previews,
}: {
  tree: typeof source.pageTree;
  tabs: LayoutTab[];
  previews: Map<string, React.ReactNode>;
}) {
  const sidebarContentRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  const path = searchPath(tree.children, pathname) ?? [];

  const root = path.findLast(isRootFolder);

  const groups = root ? groupsOf(root) : [];

  const indicator = useActiveIndicator(sidebarContentRef, pathname);

  const indicatorStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--indicator-height": `${indicator.rect?.height ?? 0}px`,
    "--indicator-width": `${indicator.rect?.width ?? 0}px`,
    "--indicator-x": `${indicator.rect?.left ?? 0}px`,
    "--indicator-y": `${indicator.rect?.top ?? 0}px`,
  };

  return (
    <div className="sticky top-[calc(--spacing(16)+1px)] h-[calc(100svh-(--spacing(16)))] w-(--sidebar-width) border-e max-lg:hidden">
      {/* oxlint-disable-next-line shadcn/no-restyle, outtrue/layout-only-classname -- the decorative page outlines sit behind the sidebar */}
      <Sidebar className="w-full bg-transparent" collapsible="none">
        {tabs.length > 1 ? (
          <SidebarHeader className="relative gap-0 py-3 ps-0 pe-2">
            <nav aria-label="Docs sections" className="text-foreground-muted">
              <SidebarMenu className="gap-0.5 px-2.5">
                {tabs.map((tab) => (
                  <SidebarMenuItem className="h-8" key={tab.url}>
                    <SidebarMenuButton
                      isActive={isLayoutTabActive(tab, path, pathname)}
                      render={<Link href={tab.url} />}
                    >
                      {tab.icon}
                      <span>{tab.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </nav>
            <Separator className="absolute inset-x-4 bottom-0 data-[orientation=horizontal]:w-auto" />
          </SidebarHeader>
        ) : null}

        <SidebarContent className="relative py-2 pe-2" ref={sidebarContentRef}>
          {indicator.rect ? (
            <span
              aria-hidden
              className={cn(
                "absolute top-0 left-0 h-(--indicator-height) w-(--indicator-width) translate-x-(--indicator-x) translate-y-(--indicator-y) rounded-lg bg-accent motion-reduce:transition-none",
                indicator.animate && "transition-box duration-200 ease-out"
              )}
              style={indicatorStyle}
            />
          ) : null}

          {groups.map((group) => (
            <SidebarGroup className="gap-1" key={group.$id}>
              {Boolean(group.name) && (
                <SidebarGroupLabel className="h-7">
                  {group.name}
                </SidebarGroupLabel>
              )}

              <SidebarGroupContent>
                <SidebarMenu className="gap-0.5">
                  {group.children.map((node) => {
                    if (node.type === "folder") {
                      return (
                        <FolderEntry
                          folder={node}
                          key={node.$id}
                          pathname={pathname}
                          previews={previews}
                        />
                      );
                    }

                    if (node.type === "separator") {
                      return null;
                    }

                    return (
                      <SidebarMenuItem key={node.url}>
                        <SidebarMenuButton
                          // oxlint-disable-next-line outtrue/layout-only-classname, shadcn/no-restyle -- the shared indicator marks the active page, so the items have no fill of their own
                          className="h-auto min-h-8 py-1.5 ps-3.5 text-foreground-muted hover:bg-transparent active:bg-transparent data-[active=true]:bg-transparent"
                          isActive={node.url === pathname}
                          render={renderLink(node, previews)}
                        >
                          <span>{node.name}</span>
                          {"status" in node && node.status === "new" ? (
                            <Badge variant="info">New</Badge>
                          ) : null}
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>

        <PreviewCard handle={previewCardHandle}>
          {({ payload }) => (
            <PreviewCardPopup
              // oxlint-disable-next-line shadcn/no-restyle, outtrue/layout-only-classname, outtrue/no-reach-in-selectors -- the media is inset, its radius only looks concentric with this padding and background
              className="w-72 bg-background-muted *:data-[slot=preview-card-viewport]:p-1 *:data-[slot=preview-card-viewport]:[--viewport-inline-padding:--spacing(1)]"
              side="inline-end"
              sideOffset={-24}
            >
              {payload !== undefined && previews.get(payload.url)}
            </PreviewCardPopup>
          )}
        </PreviewCard>
      </Sidebar>
    </div>
  );
}

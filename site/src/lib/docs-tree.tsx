import type * as PageTree from "fumadocs-core/page-tree";

import {
  AiSparklesIcon,
  Chart02Icon,
  DropdownFieldTypeIcon,
  RocketIcon,
  SourceCodeIcon,
} from "@hugeicons/core-free-icons";

import { Icon } from "@/registry/ui/icon";

import { isString } from "./type-guards";

const SECTION_ICONS = {
  Chart: Chart02Icon,
  Code: SourceCodeIcon,
  Dropdown: DropdownFieldTypeIcon,
  Rocket: RocketIcon,
  Sparkles: AiSparklesIcon,
} as const;

function isSectionIcon(
  icon: React.ReactNode
): icon is keyof typeof SECTION_ICONS {
  return isString(icon) && Object.hasOwn(SECTION_ICONS, icon);
}

const transform = (option: LayoutTab, node: PageTree.Folder) =>
  isSectionIcon(node.icon)
    ? { ...option, icon: <Icon icon={SECTION_ICONS[node.icon]} /> }
    : option;

export interface LayoutTab {
  /**
   * bind to a page tree node.
   */
  $folder?: PageTree.Folder;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  props?: React.ComponentProps<"a">;
  title: React.ReactNode;
  unlisted?: boolean;
  /**
   * Redirect URL of the folder, usually the index page
   */
  url: string;

  /**
   * Detect from a list of urls (when not bound to page tree).
   */
  urls?: Set<string>;
}

export function getLayoutTabs(tree: PageTree.Root) {
  const results: LayoutTab[] = [];

  function collect(node: PageTree.Root | PageTree.Folder, unlisted?: boolean) {
    if ("root" in node && node.root === true) {
      const url =
        node.index?.url ?? node.children.find((n) => n.type === "page")?.url;

      if (url !== undefined && url !== "") {
        const option: LayoutTab = {
          $folder: node,
          description: node.description,
          icon: node.icon,
          title: node.name,
          unlisted,
          url,
        };

        results.push(transform(option, node));
      }
    }

    for (const child of node.children) {
      if (child.type === "folder") {
        collect(child, unlisted);
      }
    }
  }

  collect(tree);

  if (tree.fallback) {
    collect(tree.fallback, true);
  }

  return results;
}

function normalize(urlOrPath: string) {
  if (urlOrPath.length > 1 && urlOrPath.endsWith("/")) {
    return urlOrPath.slice(0, -1);
  }

  return urlOrPath;
}

export function isLayoutTabActive(
  tab: LayoutTab,
  path: PageTree.Node[],
  pathname: string
) {
  if (tab.$folder) {
    const folder = tab.$folder;

    return path.some(
      (node) =>
        node.type === "folder" && (node.$id === folder.$id || node === folder)
    );
  }

  if (tab.urls) {
    return tab.urls.has(normalize(pathname));
  }

  const normalizedHref = normalize(tab.url);
  const normalizedPathname = normalize(pathname);

  return (
    normalizedHref === normalizedPathname ||
    normalizedPathname.startsWith(`${normalizedHref}/`)
  );
}

function group(
  $id: string | undefined,
  name: React.ReactNode,
  children: PageTree.Node[] = []
) {
  return { $id, children, name, type: "folder" } satisfies PageTree.Folder;
}

/**
 * Splits a root folder into sidebar groups, each a folder of pages: the leading pages (unnamed: the
 * section's name already says what they are), one group per `---Separator---`, and one per nested
 * folder. Folders nested in that one stay folders, shown as collapsible entries.
 */
export function groupsOf(root: PageTree.Folder) {
  const groups: PageTree.Folder[] = [];
  let current: PageTree.Folder | undefined;

  const nodes = root.index ? [root.index, ...root.children] : root.children;

  for (const node of nodes) {
    if (node.type === "folder") {
      const children = node.index
        ? [node.index, ...node.children]
        : node.children;

      groups.push(
        group(
          node.$id,
          node.name,
          children.filter((child) => child.type !== "separator")
        )
      );
      current = undefined;
    } else if (node.type === "separator") {
      current = group(node.$id, node.name ?? "");
      groups.push(current);
    } else {
      if (!current) {
        current = group(node.url, "");
        groups.push(current);
      }

      current.children.push(
        node.name === root.name ? { ...node, name: "Overview" } : node
      );
    }
  }

  return groups.filter((g) => g.children.length > 0);
}

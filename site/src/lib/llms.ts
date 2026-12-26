import { isValidElement } from "react";

import { asMarkdown, md } from "fumadocs-core/server";
import { llms } from "fumadocs-core/source";

import { ComponentSource } from "@/components/component-source";

import { source } from "./source";

async function MarkdownCodeBlockTabs({
  children,
}: {
  children?: React.ReactNode;
}) {
  if (!asMarkdown()) {
    return null;
  }

  const tabs: unknown[] = Array.isArray(children) ? children : [children];

  const selectedTab = tabs.find(
    (child) =>
      isValidElement<{ value?: string }>(child) && child.props.value === "npm"
  );

  if (!isValidElement<{ children?: React.ReactNode }>(selectedTab)) {
    return null;
  }

  return await md`${selectedTab.props.children}`;
}

export const docsLlms = llms(source, {
  renderPage: async (
    page
  ) => `# ${page.data.title} ${page.data.description !== undefined && page.data.description !== "" ? `- ${page.data.description}` : ""}
URL: ${page.url}
Source: https://raw.githubusercontent.com/time2code0/ui/refs/heads/main/site/content/docs/${page.path}

${await page.data.getText("processed", { components: { CodeBlockTabs: MarkdownCodeBlockTabs, ComponentSource } })}`,
});

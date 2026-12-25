import { Suspense } from "react";

import { getRegistryItem } from "@/lib/registry";
import { getMetaText } from "@/lib/registry-component";
import { Spinner } from "@/registry/ui/loading";
import { TabsList, TabsPanel } from "@/registry/ui/tabs";

import { CodeBlockTabs, CodeBlockTabsTrigger } from "./codeblock";
import { ComponentPreviewStage } from "./component-preview-stage";
import { ComponentRenderer } from "./component-renderer";
import { ComponentSource } from "./component-source";

export interface ComponentPreviewProps {
  align?: "center" | "start" | "end";
  className?: string;
  name: string;
}

export async function ComponentPreview({
  name,
  className,
  align = "center",
}: ComponentPreviewProps) {
  const item = await getRegistryItem(name);

  const metaClassName = getMetaText(item.meta, "className");

  return (
    <CodeBlockTabs className={className}>
      <div className="flex h-10 items-center gap-2 border-b px-4 text-foreground-muted [&_svg]:size-3.5">
        <TabsList className="min-w-0 overflow-x-auto" size="sm" variant="ghost">
          <CodeBlockTabsTrigger value="preview">Preview</CodeBlockTabsTrigger>
          <CodeBlockTabsTrigger value="code">Code</CodeBlockTabsTrigger>
        </TabsList>
      </div>
      <TabsPanel value="preview">
        <div
          className="relative flex min-h-72 w-full justify-center overflow-y-auto bg-stage p-10 data-[align=center]:items-center data-[align=end]:items-end data-[align=start]:items-start max-sm:px-6"
          data-align={align}
          data-slot="preview-stage"
        >
          <ComponentPreviewStage name={name}>
            <Suspense
              fallback={<Spinner className="size-5 text-foreground-muted" />}
            >
              <ComponentRenderer metaClassName={metaClassName} name={name} />
            </Suspense>
          </ComponentPreviewStage>
        </div>
      </TabsPanel>
      <TabsPanel value="code">
        <ComponentSource language="tsx" name={name} title="" />
      </TabsPanel>
    </CodeBlockTabs>
  );
}

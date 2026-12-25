import { PackageSearchIcon } from "@hugeicons/core-free-icons";

import { renderRegistryItem } from "@/lib/registry-component";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/registry/ui/empty";
import { Icon } from "@/registry/ui/icon";

import { ColorThemeScope } from "./color-theme-selector";

export function ComponentRenderer({
  name,
  metaClassName,
}: {
  name: string;
  metaClassName?: string;
}) {
  const preview = renderRegistryItem(name);

  if (preview === null) {
    return (
      <div className="my-4 border-y bg-background-muted">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Icon icon={PackageSearchIcon} />
            </EmptyMedia>
            <EmptyTitle>Component not found</EmptyTitle>
            <EmptyDescription>
              There is no{" "}
              <code className="rounded bg-background px-1.25 py-0.75 font-mono text-2sm text-foreground">
                {name}
              </code>{" "}
              in the registry to preview.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    );
  }

  return (
    <ColorThemeScope className={metaClassName} data-slot="preview">
      {preview}
    </ColorThemeScope>
  );
}

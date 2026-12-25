import { siteConfig } from "@/lib/config";
import { getRegistryItem } from "@/lib/registry";
import { isObject, isString } from "@/lib/type-guards";
import { TabsList, TabsPanel, TabsTab } from "@/registry/ui/tabs";

import { ComponentSource } from "../component-source";
import { DynamicCodeBlock } from "../dynamic-codeblock";
import { PackageManagerTabs } from "../package-manager-tabs";
import { CodeTabs } from "./code-tabs";
import { Heading } from "./heading";

async function getRegistryTree(
  name: string,
  items = new Map<string, RegistryItem>(),
  pending = [name]
): Promise<RegistryItem[]> {
  const names = [...new Set(pending)].filter(
    (pendingName) => !items.has(pendingName)
  );

  if (names.length === 0) {
    return [...items.values()];
  }

  const registryItems = await Promise.all(names.map(getRegistryItem));

  for (const item of registryItems) {
    items.set(item.name, item);
  }

  const namespacePrefix = `${siteConfig.registryNamespace}/`;

  const subItems = registryItems.flatMap((item) =>
    (item.registryDependencies ?? []).map((dependency) =>
      dependency.replace(namespacePrefix, "")
    )
  );

  return await getRegistryTree(name, items, subItems);
}

const CSS_VAR_SELECTORS = [
  ["theme", "@theme inline"],
  ["light", ":root"],
  ["dark", ".dark"],
] as const;

function isCssRules(value: unknown): value is CssRules {
  return isObject(value);
}

function printRules(rules: CssRules, depth = 0): string[] {
  const indent = "  ".repeat(depth);

  return Object.entries(rules).map(([selector, value]) => {
    if (isString(value)) {
      return `${indent}${selector}: ${value};`;
    }

    if (!isCssRules(value)) {
      return `${indent}${selector}: ${String(value)};`;
    }

    if (Object.keys(value).length === 0 && selector.startsWith("@")) {
      return `${indent}${selector};`;
    }

    return [
      `${indent}${selector} {`,
      ...printRules(value, depth + 1),
      `${indent}}`,
    ].join("\n");
  });
}

const colorValueRegex = /^(?:#|hsl|rgb|oklch|oklab|lab|lch|color\()/u;

function isColorValue(value: string) {
  return colorValueRegex.test(value) || value.includes("--color-");
}

function getCss(items: RegistryItem[]) {
  const cssVars: CssVars = {};
  const css: CssRules = {};

  for (const item of items) {
    for (const [key] of CSS_VAR_SELECTORS) {
      if (item.cssVars?.[key]) {
        cssVars[key] = { ...cssVars[key], ...item.cssVars[key] };
      }
    }

    Object.assign(css, item.css);
  }

  for (const key of ["light", "dark"] as const) {
    for (const [name, value] of Object.entries(cssVars[key] ?? {})) {
      const themeName = `color-${name}`;

      if (
        isColorValue(value) &&
        (cssVars.theme?.[themeName] === undefined ||
          cssVars.theme[themeName] === "")
      ) {
        cssVars.theme = { ...cssVars.theme, [themeName]: `var(--${name})` };
      }
    }
  }

  const blocks: string[] = [];

  for (const [key, selector] of CSS_VAR_SELECTORS) {
    const vars = cssVars[key];

    if (vars && Object.keys(vars).length > 0) {
      const declarations = Object.fromEntries(
        Object.entries(vars).map(([name, value]) => [`--${name}`, value])
      );

      blocks.push(...printRules({ [selector]: declarations }));
    }
  }

  blocks.push(...printRules(css));

  return blocks.length > 0 ? blocks.join("\n\n") : null;
}

export async function InstallationTabs({ name }: { name: string }) {
  const items = await getRegistryTree(name);

  const dependencies = [
    ...new Set(items.flatMap((item) => item.dependencies ?? [])),
  ];

  const devDependencies = [
    ...new Set(items.flatMap((item) => item.devDependencies ?? [])),
  ];

  const css = getCss(items);

  return (
    <CodeTabs>
      <TabsList variant="ghost">
        <TabsTab value="cli">CLI</TabsTab>
        <TabsTab value="manual">Manual</TabsTab>
      </TabsList>
      <TabsPanel
        // oxlint-disable-next-line outtrue/no-reach-in-selectors -- headings and code blocks sit closer together inside tabs
        className="relative [&_h3]:text-base [&_h3]:font-medium *:[figure]:first:mt-0 [&>.steps]:mt-6"
        value="cli"
      >
        <div className="not-typeset full-width">
          <PackageManagerTabs items={[name]} />
        </div>
      </TabsPanel>
      <TabsPanel
        // oxlint-disable-next-line outtrue/no-reach-in-selectors -- headings and code blocks sit closer together inside tabs
        className="relative [&_h3]:text-base [&_h3]:font-medium *:[figure]:first:mt-0 [&>.steps]:mt-6"
        value="manual"
      >
        {dependencies.length > 0 ? (
          <>
            <Heading as="h3">Install the following dependencies:</Heading>
            <div className="not-typeset full-width">
              <PackageManagerTabs command={`npm ${dependencies.join(" ")}`} />
            </div>
            {devDependencies.length > 0 ? (
              <div className="not-typeset full-width">
                <PackageManagerTabs
                  command={`npm -D ${devDependencies.join(" ")}`}
                />
              </div>
            ) : null}
          </>
        ) : null}

        <Heading as="h3">
          Copy and paste the following code into your project.
        </Heading>

        {items.flatMap((item) =>
          (item.files ?? []).map((file) => (
            <ComponentSource
              className="not-typeset full-width"
              file={file.path}
              key={`${item.name}:${file.path}`}
              name={item.name}
            />
          ))
        )}

        {css !== null && css !== "" ? (
          <>
            <Heading as="h3">Add the following to your CSS file:</Heading>
            <DynamicCodeBlock
              code={css}
              codeblock={{ className: "not-typeset full-width my-4" }}
              lang="css"
            />
          </>
        ) : null}

        <Heading as="h3">
          Update the import paths to match your project setup.
        </Heading>
      </TabsPanel>
    </CodeTabs>
  );
}

type RegistryItem = Awaited<ReturnType<typeof getRegistryItem>>;

type CssRules = NonNullable<RegistryItem["css"]>;

type CssVars = NonNullable<RegistryItem["cssVars"]>;

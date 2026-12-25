import type { ComponentPreviewProps } from "@/components/component-preview";
import type { ComponentSourceProps } from "@/components/component-source";

import { cn } from "cn";

import {
  CodeBlock,
  CodeBlockTab,
  CodeBlockTabs,
  CodeBlockTabsList,
  CodeBlockTabsTrigger,
  Pre,
} from "@/components/codeblock";
import { ComponentPreview } from "@/components/component-preview";
import { ComponentSource } from "@/components/component-source";
import { CodeTabs } from "@/components/mdx/code-tabs";
import { Heading } from "@/components/mdx/heading";
import { InstallationTabs } from "@/components/mdx/installation-tabs";
import { MediaQueryDemo } from "@/components/mdx/media-query-demo";
import { TypeTable } from "@/components/mdx/type-table";
import { PackageManagerTabs } from "@/components/package-manager-tabs";
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@/registry/ui/accordion";
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@/registry/ui/alert";
import { Kbd } from "@/registry/ui/kbd";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/registry/ui/tabs";

export const mdxComponents = {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
  Alert: ({ className, ...props }: React.ComponentProps<typeof Alert>) => (
    <Alert className={cn("my-6", className)} {...props} />
  ),
  AlertAction,
  AlertDescription,
  AlertTitle,
  a: ({ children, className, ...props }: React.ComponentProps<"a">) => (
    <a
      className={cn(
        "font-medium text-foreground underline decoration-foreground underline-offset-4 transition-colors hover:text-primary hover:decoration-primary",
        className
      )}
      {...props}
    >
      {children}
    </a>
  ),
  CodeBlockTab,
  CodeBlockTabs: ({
    className,
    ...props
  }: React.ComponentProps<typeof Tabs>) => (
    <div className={cn("not-typeset full-width", className)}>
      <CodeBlockTabs {...props} />
    </div>
  ),
  CodeBlockTabsList,
  CodeBlockTabsTrigger,
  CodeTabs,
  ComponentPreview: ({ className, ...props }: ComponentPreviewProps) => (
    <div className={cn("not-typeset full-width", className)}>
      <ComponentPreview {...props} />
    </div>
  ),
  ComponentSource: ({ className, ...props }: ComponentSourceProps) => (
    <ComponentSource
      className={cn("not-typeset full-width", className)}
      {...props}
    />
  ),
  h1: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <Heading as="h1" {...props} />
  ),
  h2: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <Heading as="h2" {...props} />
  ),
  h3: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <Heading as="h3" {...props} />
  ),
  h4: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <Heading as="h4" {...props} />
  ),
  h5: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <Heading as="h5" {...props} />
  ),
  h6: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <Heading as="h6" {...props} />
  ),
  InstallationTabs,
  Kbd,
  MediaQueryDemo,
  ol: ({ className, ...props }: React.ComponentProps<"ol">) => (
    <ol
      className={cn("list-decimal text-foreground-muted", className)}
      {...props}
    />
  ),
  PackageManagerTabs,
  p: ({ className, ...props }: React.ComponentProps<"p">) => (
    <p
      className={cn("leading-relaxed text-foreground-muted", className)}
      {...props}
    />
  ),
  pre: ({ className, ...props }: React.HTMLAttributes<HTMLPreElement>) => (
    <CodeBlock className={cn("not-typeset full-width", className)} {...props}>
      <Pre>{props.children}</Pre>
    </CodeBlock>
  ),
  Tabs: (props: React.ComponentProps<typeof Tabs>) => <Tabs {...props} />,
  TabsList: (props: React.ComponentProps<typeof TabsList>) => (
    <TabsList variant="ghost" {...props} />
  ),
  TabsPanel: ({
    className,
    ...props
  }: React.ComponentProps<typeof TabsPanel>) => (
    <TabsPanel
      className={cn(
        // oxlint-disable-next-line outtrue/no-reach-in-selectors -- headings and code blocks sit closer together inside tabs
        "relative [&_h3]:text-base [&_h3]:font-medium *:[figure]:first:mt-0 [&>.steps]:mt-6",
        className
      )}
      {...props}
    />
  ),
  TabsTab: ({ className, ...props }: React.ComponentProps<typeof TabsTab>) => (
    // oxlint-disable-next-line outtrue/layout-only-classname, shadcn/no-restyle -- matches the radius of the active tab
    <TabsTab className={cn("rounded-lg", className)} {...props} />
  ),
  TypeTable,
  ul: ({ className, ...props }: React.ComponentProps<"ul">) => (
    <ul
      className={cn("list-disc text-foreground-muted", className)}
      {...props}
    />
  ),
};

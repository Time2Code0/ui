"use client";

import { createContext, use, useCallback, useRef } from "react";

import {
  ComputerTerminal01Icon,
  Copy01Icon,
  CssFile01Icon,
  Folder01Icon,
  ThirdBracketIcon,
  Tick01Icon,
  Typescript02Icon,
} from "@hugeicons/core-free-icons";
import { cn } from "cn";
import { AnimatePresence, motion } from "motion/react";

import { isString } from "@/lib/type-guards";
import { useCopyToClipboard } from "@/registry/hooks/use-copy-to-clipboard";
import { Button } from "@/registry/ui/button";
import { Icon } from "@/registry/ui/icon";
import { ScrollArea } from "@/registry/ui/scroll-area";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/registry/ui/tabs";

export function Pre(props: React.ComponentProps<"pre">) {
  return (
    <pre
      {...props}
      className={cn(
        "w-max min-w-full py-3.5 text-2sm *:flex *:flex-col",
        "focus-visible:ring-2 focus-visible:ring-foreground focus-visible:outline-none focus-visible:ring-inset",
        props.className
      )}
    >
      {props.children}
    </pre>
  );
}

export interface CodeBlockProps extends Omit<
  React.ComponentProps<"figure">,
  "title"
> {
  /**
   * Allow to copy code with copy button
   *
   * @default true
   */
  allowCopy?: boolean | "true" | "false";

  /** Fill the height of the parent instead of scrolling after 600px. */
  fill?: boolean;

  /**
   * show line numbers
   */
  "data-line-numbers"?: boolean;

  /**
   * @default 1
   */
  "data-line-numbers-start"?: number;

  /**
   * Icon of code block
   *
   * When passed as a string, it assumes the value is the HTML of icon
   */
  icon?: React.ReactNode;
  title?: React.ReactNode;
}

function CopyButton({
  containerRef,
}: {
  containerRef: React.RefObject<HTMLElement | null>;
}) {
  const { copied, copyToClipboard } = useCopyToClipboard();

  const handleCopy = useCallback(() => {
    const pre = containerRef.current?.getElementsByTagName("pre").item(0);

    if (!pre) {
      return;
    }

    const clone = pre.cloneNode(true);

    if (!(clone instanceof HTMLElement)) {
      return;
    }

    for (const node of clone.querySelectorAll(".nd-copy-ignore")) {
      node.replaceWith("\n");
    }

    void copyToClipboard(clone.textContent);
  }, [containerRef, copyToClipboard]);

  return (
    <Button
      aria-label={copied ? "Copied" : "Copy"}
      className="hitbox-2"
      data-slot="copy-button"
      onClick={handleCopy}
      size="icon-xs"
      variant="ghost"
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          animate={{ filter: "blur(0px)", opacity: 1, scale: 1 }}
          className="text-foreground-muted transition-colors group-hover:text-foreground"
          exit={{ filter: "blur(4px)", opacity: 0, scale: 0.25 }}
          initial={{ filter: "blur(4px)", opacity: 0, scale: 0.25 }}
          key={copied ? "copied" : "copy"}
          transition={{
            bounce: 0,
            duration: 0.3,
            type: "spring",
          }}
        >
          <Icon icon={copied ? Tick01Icon : Copy01Icon} />
        </motion.div>
      </AnimatePresence>
    </Button>
  );
}

function getIconForLanguageExtension(language: string) {
  switch (language) {
    case "json": {
      return <Icon icon={ThirdBracketIcon} />;
    }

    case "css": {
      return <Icon icon={CssFile01Icon} />;
    }

    case "js":
    case "jsx":
    case "ts":
    case "tsx":
    case "typescript": {
      return <Icon icon={Typescript02Icon} />;
    }

    default: {
      return <Icon icon={Folder01Icon} />;
    }
  }
}

const CodeBlockTabsContext = createContext(false);

export function CodeBlock({
  title,
  allowCopy = true,
  icon,
  fill = false,
  children,
  className,
  style,
  ...props
}: CodeBlockProps) {
  const isInTabs = use(CodeBlockTabsContext);
  const areaRef = useRef<HTMLDivElement>(null);

  const canCopy = allowCopy === true || allowCopy === "true";
  const firstLine = props["data-line-numbers-start"] ?? 1;

  const counterStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--line-counter":
      props["data-line-numbers"] === true ? `line ${firstLine - 1}` : "none",
    ...style,
  };

  const hasTitle = title !== undefined && title !== null && title !== "";
  const renderIcon = icon ?? getIconForLanguageExtension(props.lang ?? "");

  return (
    <figure
      className={cn(
        "shiki relative my-4 border-y bg-background-muted text-sm",
        className,
        isInTabs && "my-0 border-y-0"
      )}
      dir="ltr"
      tabIndex={-1}
      {...props}
      data-slot="codeblock"
      style={counterStyle}
    >
      {hasTitle ? (
        <div className="flex h-9.5 items-center gap-2 border-b px-4 text-foreground-muted">
          {isString(renderIcon) ? (
            <div
              className="[&_svg]:size-3.5"
              // oxlint-disable-next-line react/no-danger -- the markup is an icon that fumadocs generates from the language at build time
              dangerouslySetInnerHTML={{
                __html: renderIcon,
              }}
            />
          ) : (
            renderIcon
          )}

          <figcaption className="flex-1 truncate font-mono">{title}</figcaption>
          <div className="-me-2 empty:hidden">
            {canCopy ? <CopyButton containerRef={areaRef} /> : null}
          </div>
        </div>
      ) : (
        <div className="absolute top-1.5 right-1.5 z-10 empty:hidden">
          {canCopy ? <CopyButton containerRef={areaRef} /> : null}
        </div>
      )}

      <ScrollArea
        className={cn(
          // oxlint-disable-next-line outtrue/no-reach-in-selectors -- keeps the scrollbars clear of the rounded corners
          "[counter-set:var(--line-counter)] **:data-[slot=scroll-area-scrollbar]:data-[orientation=horizontal]:mx-2 **:data-[slot=scroll-area-scrollbar]:data-[orientation=vertical]:my-2",
          !fill && "flex max-h-150 flex-col"
        )}
        ref={areaRef}
        scrollFade
      >
        {children}
      </ScrollArea>
    </figure>
  );
}

export function CodeBlockTabs({
  ref,
  className,
  ...props
}: React.ComponentProps<typeof Tabs>) {
  return (
    <CodeBlockTabsContext value>
      <Tabs
        className={cn("my-4 gap-0 border-y bg-background-muted", className)}
        {...props}
      />
    </CodeBlockTabsContext>
  );
}

export function CodeBlockTabsList({
  children,
  className,
  prefix,
  ...props
}: Omit<React.ComponentProps<typeof TabsList>, "prefix"> & {
  /** rendered between the icon and the tabs */
  prefix?: React.ReactNode;
}) {
  return (
    <div className="flex h-10 items-center gap-2 border-b px-4 text-foreground-muted [&_svg]:size-3.5">
      <Icon icon={ComputerTerminal01Icon} />
      {prefix}

      <TabsList
        className={cn("min-w-0 overflow-x-auto", className)}
        size="sm"
        variant="ghost"
        {...props}
      >
        {children}
      </TabsList>
    </div>
  );
}

export function CodeBlockTabsTrigger({
  children,
  className,
  ...props
}: React.ComponentProps<typeof TabsTab>) {
  return (
    <TabsTab
      // oxlint-disable-next-line outtrue/layout-only-classname -- file names are set in the code font and sit closer together than other tabs
      className={cn(
        // oxlint-disable-next-line shadcn/no-restyle -- see above
        "h-7 grow-0 rounded-md px-2 font-mono text-2sm font-normal hover:text-foreground",
        className
      )}
      {...props}
    >
      {children}
    </TabsTab>
  );
}

export function CodeBlockTab(props: React.ComponentProps<typeof TabsPanel>) {
  return <TabsPanel {...props} />;
}

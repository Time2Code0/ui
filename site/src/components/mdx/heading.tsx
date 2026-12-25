"use client";

import { useCallback } from "react";

import { CopyCheckIcon, Link01Icon } from "@hugeicons/core-free-icons";
import { cn } from "cn";

import { useCopyToClipboard } from "@/registry/hooks/use-copy-to-clipboard";
import { Button } from "@/registry/ui/button";
import { Icon } from "@/registry/ui/icon";

type Types = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

type HeadingProps<T extends Types> = Omit<React.ComponentProps<T>, "as"> & {
  as?: T;
};

export function Heading<T extends Types = "h1">({
  as,
  ...props
}: HeadingProps<T>) {
  const As = as ?? "h1";
  const id = props.id ?? "";
  const { copyToClipboard, copied } = useCopyToClipboard();

  const handleCopy = useCallback(() => {
    const url = new URL(window.location.href);
    url.hash = id;
    void copyToClipboard(url.toString());
  }, [copyToClipboard, id]);

  if (id === "") {
    return <As {...props} />;
  }

  return (
    <As
      {...props}
      className={cn(
        "group/heading flex scroll-m-32 items-center gap-1",
        props.className
      )}
    >
      <a data-not-typeset href={`#${id}`}>
        {props.children}
      </a>
      <span className="not-typeset inline-flex shrink-0 opacity-0 transition-opacity group-hover/heading:opacity-100 focus-within:opacity-100">
        <Button
          aria-label="Copy anchor link"
          onClick={handleCopy}
          size="icon-xs"
          variant="ghost"
        >
          <Icon
            className="text-foreground-muted"
            icon={copied ? CopyCheckIcon : Link01Icon}
          />
        </Button>
      </span>
    </As>
  );
}

"use client";

import { useCallback, useState } from "react";

import { Copy01Icon, Tick01Icon } from "@hugeicons/core-free-icons";
import { AnimatePresence, motion } from "motion/react";

import { useCopyToClipboard } from "@/registry/hooks/use-copy-to-clipboard";
import { Button } from "@/registry/ui/button";
import { Icon } from "@/registry/ui/icon";

const cache = new Map<string, string>();

async function fetchMarkdown(url: string) {
  const cached = cache.get(url);

  if (cached !== undefined) {
    return cached;
  }

  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`The server responded with ${response.status}`);
    }

    const markdown = await response.text();
    cache.set(url, markdown);

    return markdown;
  } catch (error) {
    console.error(error);

    return null;
  }
}

export function CopyMarkdownButton({ markdownUrl }: { markdownUrl: string }) {
  const { copied, copyToClipboard } = useCopyToClipboard();
  const [isLoading, setIsLoading] = useState(false);

  const copyMarkdown = useCallback(async () => {
    setIsLoading(!cache.has(markdownUrl));
    const markdown = await fetchMarkdown(markdownUrl);
    setIsLoading(false);

    if (markdown !== null) {
      await copyToClipboard(markdown);
    }
  }, [markdownUrl, copyToClipboard]);

  const handleCopy = useCallback(() => {
    void copyMarkdown();
  }, [copyMarkdown]);

  return (
    <Button disabled={isLoading} onClick={handleCopy} variant="secondary">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          animate={{ filter: "blur(0px)", opacity: 1, scale: 1 }}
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
      <span>Copy Markdown</span>
    </Button>
  );
}

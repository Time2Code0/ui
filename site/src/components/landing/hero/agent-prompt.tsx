"use client";

import { useCallback, useId } from "react";

import { Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { cn } from "cn";
import { AnimatePresence, motion } from "motion/react";

import {
  ClaudeIcon,
  CodexIcon,
  CursorMarkIcon,
} from "@/components/brand-icons";
import { siteConfig } from "@/lib/config";
import { useCopyToClipboard } from "@/registry/hooks/use-copy-to-clipboard";
import { Button } from "@/registry/ui/button";
import { Icon } from "@/registry/ui/icon";

const prompt = `Build with time2code/ui: ${siteConfig.url.replace(/^https?:\/\//u, "")}/llms.txt`;

const agents = [
  {
    className:
      "bg-linear-to-b from-claude-light to-claude shadow-bubble [&_path]:fill-white",
    icon: ClaudeIcon,
    name: "Claude",
  },
  {
    className: "bg-linear-to-b from-white to-codex shadow-bubble",
    icon: CodexIcon,
    name: "Codex",
  },
  {
    className: "bg-linear-to-b from-cursor to-black shadow-bubble-dark",
    icon: CursorMarkIcon,
    name: "Cursor",
  },
];

const trayStyle: React.CSSProperties & Record<`--${string}`, string | number> =
  {
    "--tray-shape":
      "shape(from 0 0, line to calc(var(--tab-w) - var(--sweep)) 0, curve to var(--tab-w) var(--label-h) with calc(var(--tab-w) - 0.333 * var(--sweep)) 0 / calc(var(--tab-w) - 0.667 * var(--sweep)) var(--label-h), line to calc(100% - var(--tray-r)) var(--label-h), arc to 100% calc(var(--label-h) + var(--tray-r)) of var(--tray-r) cw, line to 0 calc(var(--label-h) + var(--tray-r)), close)",
  };

export function AgentPrompt({ className }: { className?: string }) {
  const { copied, copyToClipboard } = useCopyToClipboard();
  const labelId = useId();
  const promptId = useId();

  const handleCopy = useCallback(() => {
    void copyToClipboard(prompt);
  }, [copyToClipboard]);

  return (
    <div
      className={cn(
        "grid w-full max-w-120 grid-cols-[minmax(0,1fr)] grid-rows-[var(--label-h)_auto] [--bubble-step:calc(0.66*var(--bubble))] [--bubble:1.125rem] [--cap:0.5rem] [--label-h:1.75rem] [--sweep:1.5rem] [--tab-r:0.875rem] [--tab-w:11.25rem] [--tray-r:0.75rem]",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="rounded-ss-(--tab-r) bg-foreground [clip-path:var(--tray-shape)] [grid-area:1/1/3/2]"
        style={trayStyle}
      />

      <div className="relative flex items-center gap-2 ps-(--cap) text-xs font-medium text-background/85 [grid-area:1/1]">
        <span
          aria-hidden="true"
          className="grid w-[calc(2*var(--bubble-step)+var(--bubble))] flex-none"
        >
          {agents.map(({ className: bubble, icon: AgentIcon, name }, index) => {
            const bubbleStyle: React.CSSProperties &
              Record<`--${string}`, string | number> = {
              "--bubble-offset": `calc(${index} * var(--bubble-step))`,
              "--z-index": agents.length - index,
            };

            return (
              <span
                className={cn(
                  "z-(--z-index) grid size-(--bubble) translate-x-(--bubble-offset) place-items-center rounded-full [grid-area:1/1]",
                  bubble
                )}
                key={name}
                style={bubbleStyle}
              >
                <AgentIcon className="size-[calc(0.6*var(--bubble))]" />
              </span>
            );
          })}
        </span>
        <span className="select-none" id={labelId}>
          Build with agents
        </span>
      </div>

      <Button
        aria-describedby={`${labelId} ${promptId}`}
        aria-label={copied ? "Copied" : "Copy agent prompt"}
        // oxlint-disable-next-line shadcn/no-restyle, shadcn/no-arbitrary-values, outtrue/layout-only-classname, outtrue/no-raw-values -- shaped to fit the tray, and it holds a scrollable command instead of a label
        className="-m-[0.5px] h-auto justify-start rounded-[calc(var(--tray-r)+0.5px)] py-1.5 ps-3 pe-2.5 font-normal shadow-[0_1px_2px_rgb(0_0_0/0.04)] [grid-area:2/1]"
        onClick={handleCopy}
        variant="secondary"
      >
        <span
          aria-hidden="true"
          className="font-mono text-2sm leading-6 text-foreground-muted"
        >
          ❯
        </span>
        <span
          className="h-6 min-w-0 flex-1 [scrollbar-width:none] overflow-x-auto [mask-image:linear-gradient(to_right,#000_calc(100%-1rem),transparent)] pe-1.5 text-start font-mono text-2sm leading-6"
          id={promptId}
        >
          {prompt}
        </span>

        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            animate={{ filter: "blur(0px)", opacity: 1, scale: 1 }}
            className="grid size-6 shrink-0 place-items-center text-foreground-muted transition-colors group-hover:text-foreground"
            exit={{ filter: "blur(4px)", opacity: 0, scale: 0.25 }}
            initial={{ filter: "blur(4px)", opacity: 0, scale: 0.25 }}
            key={copied ? "copied" : "copy"}
            transition={{
              bounce: 0,
              duration: 0.3,
              type: "spring",
            }}
          >
            <Icon icon={copied ? Tick02Icon : Copy01Icon} />
          </motion.span>
        </AnimatePresence>
      </Button>
      <output className="sr-only">{copied ? "Agent prompt copied" : ""}</output>
    </div>
  );
}

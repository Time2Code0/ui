"use client";

import type { UseShikiOptions } from "fumadocs-core/highlight/shiki/react";
import type { ComponentProps } from "react";
import type { CodeBlockProps } from "./codeblock";

import { createContext, use, useId } from "react";

import { cn } from "cn";
import { defaultShikiFactory } from "fumadocs-core/highlight/shiki/full";
import { useShikiDynamic } from "fumadocs-core/highlight/shiki/react";

import { isString } from "@/lib/type-guards";

import { CodeBlock, Pre } from "./codeblock";

export interface DynamicCodeblockProps {
  code: string;
  /**
   * Extra props for the underlying `<CodeBlock />` component.
   *
   * Ignored if you defined your own `pre` component in `options.components`.
   */
  codeblock?: CodeBlockProps;
  lang: string;
  options?: DistributiveOmit<UseShikiOptions, "lang">;
  /**
   * Wrap in React `<Suspense />` and provide a fallback.
   *
   * @default true
   */
  wrapInSuspense?: boolean;
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

const DEFAULT_OPTIONS: NonNullable<DynamicCodeblockProps["options"]> = {
  themes: { dark: "github-dark", light: "github-light" },
};

const PropsContext = createContext<CodeBlockProps | undefined>(undefined);

function DefaultPre(props: ComponentProps<"pre">) {
  const extraProps = use(PropsContext);

  return (
    <CodeBlock
      {...props}
      {...extraProps}
      className={cn("my-0", props.className, extraProps?.className)}
      style={{}}
    >
      <Pre>{props.children}</Pre>
    </CodeBlock>
  );
}

function Placeholder({
  code,
  components,
}: {
  code: string;
  components: UseShikiOptions["components"];
}) {
  const PlaceholderPre = isString(components?.pre)
    ? "pre"
    : (components?.pre ?? "pre");

  const Code = isString(components?.code)
    ? "code"
    : (components?.code ?? "code");

  return (
    <PlaceholderPre>
      <Code>
        {code.split("\n").map((line, index) => (
          <span className="line" key={index}>
            {line}
          </span>
        ))}
      </Code>
    </PlaceholderPre>
  );
}

export function DynamicCodeBlock({
  lang,
  code,
  codeblock,
  options = DEFAULT_OPTIONS,
  wrapInSuspense = true,
}: DynamicCodeblockProps) {
  const id = useId();

  const shikiOptions: UseShikiOptions = {
    defaultColor: false,
    lang,
    ...options,
    components: {
      pre: DefaultPre,
      ...options.components,
    },
  };

  let node = useShikiDynamic(
    () => defaultShikiFactory.getOrInit(),
    code,
    shikiOptions,
    [id, lang, code]
  );

  if (wrapInSuspense) {
    node ??= <Placeholder code={code} components={shikiOptions.components} />;
  }

  return <PropsContext value={codeblock}>{node}</PropsContext>;
}

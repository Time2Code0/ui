import type { HighlightOptions } from "fumadocs-core/highlight";
import type { CodeBlockProps } from "./codeblock";

import { cacheLife } from "next/cache";

import { cn } from "cn";
import { highlight } from "fumadocs-core/highlight";

import { CodeBlock, Pre } from "./codeblock";

export type DynamicCodeBlockProps = HighlightOptions & {
  code: string;

  /**
   * Extra props for the underlying `<CodeBlock />` component.
   *
   * Ignored if you defined your own `pre` component in `components`.
   */
  codeblock?: CodeBlockProps;
};

export async function DynamicCodeBlock({
  code,
  codeblock,
  lang,
  ...options
}: DynamicCodeBlockProps) {
  // WARNING: Shiki reads the current time while highlighting; without the cache the page can't be prerendered.
  "use cache";
  cacheLife("max");

  return await highlight(code, {
    defaultColor: false,
    ...options,
    components: {
      pre: (props) => (
        <CodeBlock
          {...props}
          {...codeblock}
          className={cn("my-0", props.className, codeblock?.className)}
          lang={lang}
        >
          <Pre>{props.children}</Pre>
        </CodeBlock>
      ),
      ...options.components,
    },
    lang,
  });
}

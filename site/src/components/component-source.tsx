import type { CodeBlockProps } from "./codeblock";

import fs from "node:fs/promises";
import path from "node:path";

import { cacheLife } from "next/cache";

import { cn } from "cn";
import { asMarkdown, md } from "fumadocs-core/server";

import { getRegistryItem } from "@/lib/registry";

import { DynamicCodeBlock } from "./dynamic-codeblock";

const REGISTRY_PREFIX_REGEX = /^src\/registry\//u;
const ROOT_DIRECTORY_REGEX = /^(?:hooks|lib)\//u;

function normalizeFilePath(filePath: string) {
  const relativePath = filePath.replace(REGISTRY_PREFIX_REGEX, "");

  if (ROOT_DIRECTORY_REGEX.test(relativePath)) {
    return relativePath;
  }

  return `components/${relativePath}`;
}

async function readSourceFile(src: string) {
  "use cache";
  cacheLife("max");

  return await fs.readFile(path.join(process.cwd(), src), "utf-8");
}

async function readRegistryFile(name: string, filePath: string | undefined) {
  const { files = [] } = await getRegistryItem(name);

  const file =
    filePath === undefined
      ? files[0]
      : files.find((candidate) => candidate.path === filePath);

  return {
    code: file?.content,
    fileTitle: file ? normalizeFilePath(file.path) : undefined,
  };
}

export type ComponentSourceProps = {
  language?: string;
  title?: string;
  className?: string;
  codeblock?: CodeBlockProps;
} & (
  | {
      name: string;
      file?: string;
      src?: never;
    }
  | { name?: never; file?: never; src: string }
);

async function toMarkdown(code: string, lang: string) {
  const codeBlock = `\`\`\`${lang}\n${code}\n\`\`\``;

  return await md`${codeBlock}`;
}

export async function ComponentSource({
  name,
  file: filePath,
  src,
  title: defaultTitle,
  language,
  className,
  codeblock,
}: ComponentSourceProps) {
  const { code, fileTitle } =
    name === undefined
      ? { code: await readSourceFile(src), fileTitle: undefined }
      : await readRegistryFile(name, filePath);

  if (code === undefined || code === "") {
    return null;
  }

  const title = defaultTitle ?? fileTitle;
  const lang = language ?? title?.split(".").pop() ?? "tsx";

  if (asMarkdown()) {
    return await toMarkdown(code, lang);
  }

  return (
    <DynamicCodeBlock
      code={code}
      codeblock={{
        ...codeblock,
        className: cn("my-4", className, codeblock?.className),
        title,
      }}
      lang={lang}
    />
  );
}

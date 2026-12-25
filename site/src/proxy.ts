import type { NextRequest } from "next/server";

import { NextResponse } from "next/server";

import { isMarkdownPreferred, rewritePath } from "fumadocs-core/negotiation";

const llmsPath = rewritePath("/docs/*path", "/llms.mdx/*path");

const markdownPath = rewritePath("/docs{/*path}.md{x}", "/llms.mdx{/*path}");

export default function proxy(request: NextRequest) {
  const resultMd = markdownPath.rewrite(request.nextUrl.pathname);

  if (resultMd !== false) {
    return NextResponse.rewrite(new URL(resultMd, request.url));
  }

  if (isMarkdownPreferred(request)) {
    const resultLlm = llmsPath.rewrite(request.nextUrl.pathname);

    if (resultLlm !== false) {
      return NextResponse.rewrite(new URL(resultLlm, request.url), {
        headers: { Vary: "Accept" },
      });
    }
  }

  return NextResponse.next();
}

import type { LoaderPlugin } from "fumadocs-core/source";

import { loader } from "fumadocs-core/source";
import { metaSchema, pageSchema } from "fumadocs-core/source/schema";
import { defineDocs } from "fumadocs-mdx/macro";
import { z } from "zod";

import { isString } from "./type-guards";

const docs = defineDocs({
  docs: {
    async: true,
    lastModified: true,
    postprocess: {
      includeProcessedMarkdown: {
        output: "function",
      },
    },
    schema: pageSchema.extend({
      links: z
        .object({
          api: z.string().optional(),
        })
        .optional(),
      overview: z.string().optional(),
      status: z.enum(["new"]).optional(),
    }),
  },
  meta: {
    schema: metaSchema.extend({
      description: z.string().optional(),
    }),
  },
});

const statusPlugin: LoaderPlugin = {
  name: "status",
  transformPageTree: {
    file(node, filePath) {
      if (filePath === undefined || filePath === "") {
        return node;
      }

      const file = this.storage.read(filePath);

      if (
        file?.format === "page" &&
        "status" in file.data &&
        isString(file.data.status)
      ) {
        return { ...node, status: file.data.status };
      }

      return node;
    },
  },
};

export const source = loader({
  baseUrl: "/docs",
  plugins: [statusPlugin],
  source: docs.toFumadocsSource(),
});

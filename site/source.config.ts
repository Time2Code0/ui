import { remarkSteps } from "fumadocs-core/mdx-plugins/remark-steps";
import { defineConfig } from "fumadocs-mdx/config";
import lastModified from "fumadocs-mdx/plugins/last-modified";
import {
  createFileSystemGeneratorCache,
  createGenerator,
  remarkAutoTypeTable,
} from "fumadocs-typescript";

const INTERNAL_PROPS = new Set([
  "geometryScrubbing",
  "loadingPulseMode",
  "motionReplayKey",
  "revealSignature",
]);

const baseGenerator = createGenerator({
  cache: createFileSystemGeneratorCache(".next/fumadocs-typescript"),
});

const generator: typeof baseGenerator = {
  ...baseGenerator,
  generateTypeTable: async (props, options) => {
    const docs = await baseGenerator.generateTypeTable(props, options);

    return docs.map((doc) => ({
      ...doc,
      entries: doc.entries.filter(({ name }) => !INTERNAL_PROPS.has(name)),
    }));
  },
};

export default defineConfig({
  mdxOptions: {
    remarkPlugins: [
      [remarkSteps, { step: "step", steps: "steps" }],
      [remarkAutoTypeTable, { generator }],
    ],
  },
  plugins: [lastModified()],
});

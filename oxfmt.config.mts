import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

const sameBlock = { newlinesBetween: false };

export default defineConfig({
  ...ultracite,
  ignorePatterns: [
    ...ultracite.ignorePatterns,
    "site/src/registry/__index__.tsx",
  ],
  // WARNING: keep code fences as written, formatting them ends every JSX usage snippet with a stray semicolon.
  overrides: [
    {
      files: ["**/*.md", "**/*.mdx"],
      options: { embeddedLanguageFormatting: "off" },
    },
  ],
  sortImports: {
    ...ultracite.sortImports,
    customGroups: [
      {
        elementNamePattern: ["react", "react-dom"],
        groupName: "react",
        modifiers: ["value"],
      },
      {
        elementNamePattern: ["next", "next/**"],
        groupName: "next",
        modifiers: ["value"],
      },
    ],
    groups: [
      "type-builtin",
      sameBlock,
      "type-external",
      sameBlock,
      "type-internal",
      sameBlock,
      ["type-parent", "type-sibling", "type-index"],
      "value-builtin",
      "react",
      sameBlock,
      "next",
      "value-external",
      "value-internal",
      ["value-parent", "value-sibling", "value-index"],
      "unknown",
    ],
  },
  sortTailwindcss: {
    ...ultracite.sortTailwindcss,
    stylesheet: "./site/src/styles/globals.css",
  },
});

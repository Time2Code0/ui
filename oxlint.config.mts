import outtrue from "outtrue";
import { defineConfig } from "oxlint";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import landmines from "ultracite/oxlint/landmines";
import next from "ultracite/oxlint/next";
import react from "ultracite/oxlint/react";
import shadcn from "ultracite/oxlint/shadcn";
import vitest from "ultracite/oxlint/vitest";

const STYLED_BY_CONSUMER = [
  "Collapsible",
  "CollapsibleTrigger",
  "ContextMenuTrigger",
  "MiddleTruncate",
  "Portal",
  "RadioPrimitive.Root",
  "ScrollArea",
  "Tabs",
  "TabsPanel",
  "TooltipTrigger",
];

const PADDED_BY_CONSUMER = [
  "Card",
  "CardFrameAction",
  "CardFrameFooter",
  "CardFrameHeader",
  "CardPanel",
  "CheckboxGroup",
  "DialogPanel",
  "DrawerContent",
  "DrawerPanel",
  "Empty",
  "Field",
  "Fieldset",
  "Form",
  "Group",
  "RadioGroup",
  "SheetPanel",
  "SidebarContent",
  "SidebarGroup",
  "SidebarHeader",
  "SidebarMenu",
  "SidebarMenuSub",
  "ToggleGroup",
];

const TABLE_CELLS = ["TableCell", "TableHead"];

const PLACEHOLDERS = ["Skeleton"];

const GLYPHS = ["Icon", "Spinner"];

const MINIATURES = ["site/src/components/thumbnails.tsx"];

const SAMPLE_COLORS = [
  "site/src/registry/charts/chart-patterns/pattern-preset.tsx",
  "site/src/registry/particles/{avatar,charts,color-picker,preview-card,table}/**",
];

const MORE_LAYOUT_UTILITIES = [
  "^hitbox-",
  "^(?:no-scrollbar|not-typeset|table-fixed)$",
  "^text-(?:center|end|start)$",
  "^\\[--(?:avatar|cell|thumb)-size:",
];

const SPACING = "^(?:p[xytrblse]?|gap(?:-[xy])?)-";
const TYPOGRAPHY = "^(?:font|leading|tabular|text|tracking)-";

const named = (components: string[]) => `^(?:${components.join("|")})$`;

const allowEach = (components: string[], classes: string[]) =>
  Object.fromEntries(components.map((component) => [component, classes]));

export default defineConfig({
  env: core.env,
  extends: [core, react, next, shadcn, landmines, antiSlop, vitest],
  ignorePatterns: [...core.ignorePatterns, "site/src/registry/__index__.tsx"],
  jsPlugins: [
    ...shadcn.jsPlugins,
    ...landmines.jsPlugins,
    { name: "outtrue", specifier: "outtrue" },
  ],
  options: { typeAware: true },
  overrides: [
    {
      files: ["site/src/components/brand-icons.tsx"],
      rules: {
        "outtrue/no-raw-values": "off",
        "shadcn/no-arbitrary-values": "off",
        "shadcn/no-raw-colors": "off",
      },
    },
    {
      files: MINIATURES,
      rules: {
        "outtrue/no-raw-values": "off",
        "shadcn/no-arbitrary-values": "off",
      },
    },
    {
      files: SAMPLE_COLORS,
      rules: {
        "outtrue/no-raw-values": "off",
        "shadcn/no-arbitrary-values": "off",
        "shadcn/no-raw-colors": "off",
      },
    },
    {
      files: ["site/src/registry/**"],
      rules: {
        "nextjs/no-img-element": "off",
      },
    },
    {
      files: ["site/src/registry/charts/chart-grid/grid.tsx"],
      rules: {
        "outtrue/no-duplicate-primitives": "off",
      },
    },
    {
      files: [
        "site/src/registry/charts/chart-grid/grid.tsx",
        "site/src/registry/charts/chart-patterns/patterns/**",
        "site/src/registry/marketing/{confetti,particles,pattern}.tsx",
        "site/src/registry/particles/color-picker/**",
        "site/src/registry/ui/color-picker.tsx",
      ],
      rules: {
        "anti-slop/no-shape-in-symbol-names": "off",
      },
    },
    {
      files: ["site/src/registry/hooks/use-scroll-accelerated-clock.ts"],
      rules: {
        "outtrue/one-way-imports": "off",
      },
    },
    {
      files: ["site/src/registry/particles/**"],
      rules: {
        "no-alert": "off",
      },
    },
    {
      files: ["site/src/registry/ui/**"],
      rules: {
        "outtrue/layout-only-classname": "off",
        "shadcn/no-arbitrary-values": "off",
        "shadcn/no-restyle": "off",
        "shadcn/require-static-classes": "off",
      },
    },
  ],
  // oxlint-disable-next-line typescript/no-unsafe-assignment
  rules: {
    ...outtrue.configs.recommended.rules,
    "func-style": ["error", "declaration", { allowArrowFunctions: true }],
    "jsx-a11y/label-has-associated-control": [
      "error",
      { controlComponents: ["Switch"] },
    ],
    "outtrue/index-in-sync": "off",
    "outtrue/layout-only-classname": [
      "error",
      {
        allow: MORE_LAYOUT_UTILITIES,
        allowFor: {
          ...allowEach(STYLED_BY_CONSUMER, ["."]),
          ...allowEach(PADDED_BY_CONSUMER, [SPACING]),
          ...allowEach(TABLE_CELLS, [SPACING, TYPOGRAPHY]),
          ...allowEach(PLACEHOLDERS, ["^rounded-"]),
          ...allowEach(GLYPHS, ["."]),
        },
      },
    ],
    "outtrue/one-way-imports": [
      "error",
      {
        layers: [
          "src/registry/hooks",
          "src/registry/ui",
          "src/registry/charts",
          "src/registry/marketing",
          "src/registry/particles",
          "src/registry/blocks",
          "src/components",
          "src/app",
        ],
      },
    ],
    "shadcn/no-inline-styles": [
      "error",
      {
        allowDynamicIdentifiers: [
          "columnStyle",
          "panelStyle",
          "rowStyle",
          "themeStyle",
        ],
        contracts: [
          {
            allow: [
              "filter",
              "height",
              "left",
              "opacity",
              "originX",
              "originY",
              "rotate",
              "scale",
              "scaleX",
              "scaleY",
              "strokeDashoffset",
              "top",
              "transform",
              "transformOrigin",
              "transformPerspective",
              "width",
              "x",
              "y",
            ],
            pattern: "^motion\\.",
          },
        ],
      },
    ],
    "shadcn/no-restyle": [
      "error",
      {
        allow: ["layout"],
        contracts: [
          {
            allow: [
              "layout",
              "color",
              "effects",
              "motion",
              "shape",
              "spacing",
              "typography",
            ],
            pattern: named(STYLED_BY_CONSUMER),
          },
          { allow: ["layout", "spacing"], pattern: named(PADDED_BY_CONSUMER) },
          {
            allow: ["layout", "color", "spacing", "typography"],
            pattern: named(TABLE_CELLS),
          },
          { allow: ["layout", "shape"], pattern: named(PLACEHOLDERS) },
          {
            allow: ["layout", "color", "effects", "motion"],
            pattern: named(GLYPHS),
          },
        ],
      },
    ],
    "sort-imports": [
      "error",
      { ignoreCase: true, ignoreDeclarationSort: true },
    ],
  },
  settings: {
    outtrue: { primitives: "src/registry/ui" },
    shadcn: {
      ignoreImports: ["^@/registry/ui/link$"],
      ui: "@/registry/ui",
      variantFunctions: [
        "alertFrameVariants",
        "alertVariants",
        "badgeVariants",
        "buttonVariants",
        "emptyMediaVariants",
        "fieldVariants",
        "groupVariants",
        "inputGroupAddonVariants",
        "selectTriggerVariants",
        "sidebarMenuButtonVariants",
        "toggleVariants",
        "typographyVariants",
      ],
    },
  },
});

import type { RegistryItem } from "@shadcn/registry/schema";

import { createElement } from "react";

import { Index } from "@/registry/__index__";

import { isString } from "./type-guards";

function isIndexed(name: string): name is keyof typeof Index {
  return Object.hasOwn(Index, name);
}

/** A live registry item, or `null` when it has no component. */
export function renderRegistryItem(name: string) {
  return isIndexed(name) ? createElement(Index[name]) : null;
}

/** A text field of an item's `meta`, which can hold any JSON value. */
export function getMetaText(meta: RegistryItem["meta"], key: string) {
  const value: unknown = meta?.[key];

  return isString(value) ? value : undefined;
}

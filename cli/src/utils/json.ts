import { readFile } from "node:fs/promises";

import { z } from "zod";

const jsonObjectSchema = z.record(z.string(), z.json());

export type JsonObject = z.infer<typeof jsonObjectSchema>;

/** Reads a JSON file whose top level is an object, throws for anything else. */
export async function readJsonObject(file: string) {
  return jsonObjectSchema.parse(JSON.parse(await readFile(file, "utf-8")));
}

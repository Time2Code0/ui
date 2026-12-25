import type { JsonObject } from "../../src/utils/json";

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach } from "vitest";

const tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(
    tempDirs.splice(0).map(async (dir) => {
      await rm(dir, { force: true, recursive: true });
    })
  );
});

/** File contents by path, objects are written as JSON. */
export type FixtureFiles = Record<string, JsonObject | string>;

function isText(content: JsonObject | string): content is string {
  return typeof content === "string";
}

/** A temporary directory with the given files, removed after each test. */
export async function createFixture(files: FixtureFiles) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "time2code-test-"));
  tempDirs.push(dir);

  await Promise.all(
    Object.entries(files).map(async ([file, content]) => {
      const filePath = path.join(dir, file);
      await mkdir(path.dirname(filePath), { recursive: true });
      await writeFile(
        filePath,
        isText(content) ? content : JSON.stringify(content, null, 2)
      );
    })
  );

  return dir;
}

/**
 * A Next.js app like the `next` template. Its dependencies are declared, so
 * adding components never runs a package manager.
 */
export function nextAppFiles(overrides: FixtureFiles = {}) {
  return {
    "next.config.ts": "export default {};\n",
    "package.json": {
      dependencies: { cn: "^0.2.6", next: "16.4.1", react: "19.3.0" },
      name: "app",
    },
    "pnpm-lock.yaml": "lockfileVersion: '9.0'\n",
    "src/app/layout.tsx": "export default function Layout() {}\n",
    "src/styles/globals.css": '@import "tailwindcss";\n',
    "tsconfig.json":
      '{\n  // comments are allowed\n  "compilerOptions": { "paths": { "@/*": ["./src/*"] } },\n}\n',
    ...overrides,
  };
}

import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  createFixture,
  nextAppFiles,
} from "../../test/helpers/project.fixture";
import {
  getWorkspaceTargets,
  isMonorepoRoot,
  parsePnpmWorkspacePackages,
} from "./monorepo";

describe(parsePnpmWorkspacePackages, () => {
  it("reads the package globs and ignores other keys", () => {
    const content = `packages:
  - "apps/*"
  - 'packages/*' # shared code
  - site

ignoredBuiltDependencies:
  - sharp
`;

    expect(parsePnpmWorkspacePackages(content)).toStrictEqual([
      "apps/*",
      "packages/*",
      "site",
    ]);
  });
});

describe(isMonorepoRoot, () => {
  it("is true for pnpm and npm workspaces", async () => {
    const pnpm = await createFixture({
      "package.json": {},
      "pnpm-workspace.yaml": "packages:\n  - apps/*\n",
    });

    const npm = await createFixture({
      "package.json": { workspaces: ["apps/*"] },
    });

    await expect(isMonorepoRoot(pnpm)).resolves.toBeTruthy();
    await expect(isMonorepoRoot(npm)).resolves.toBeTruthy();
  });

  it("is false for a standalone app with a pnpm-workspace.yaml", async () => {
    const cwd = await createFixture(
      nextAppFiles({
        "pnpm-workspace.yaml": "ignoredBuiltDependencies:\n  - sharp\n",
      })
    );

    await expect(isMonorepoRoot(cwd)).resolves.toBeFalsy();
  });
});

describe(getWorkspaceTargets, () => {
  it("lists apps and React packages", async () => {
    const cwd = await createFixture({
      "apps/docs/package.json": { name: "docs" },
      "apps/docs/vite.config.ts": "export default {};\n",
      "apps/web/next.config.ts": "export default {};\n",
      "apps/web/package.json": { name: "web" },
      "package.json": {},
      "packages/config/package.json": { name: "config" },
      "packages/ui/package.json": { peerDependencies: { react: "*" } },
      "pnpm-workspace.yaml": "packages:\n  - apps/*\n  - packages/*\n",
    });

    await expect(getWorkspaceTargets(cwd)).resolves.toStrictEqual([
      { name: "apps/docs", path: path.join(cwd, "apps/docs") },
      { name: "apps/web", path: path.join(cwd, "apps/web") },
      { name: "packages/ui", path: path.join(cwd, "packages/ui") },
    ]);
  });
});

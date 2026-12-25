import type { RegistryServer } from "../../test/helpers/registry-server.fixture";
import type { AddOptions } from "./add";

import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  createFixture,
  nextAppFiles,
} from "../../test/helpers/project.fixture";
import { startRegistryServer } from "../../test/helpers/registry-server.fixture";
import { runAdd } from "./add";

const read = async (cwd: string, file: string) =>
  await readFile(path.join(cwd, file), "utf-8");

const monorepo = async () =>
  await createFixture({
    ...Object.fromEntries(
      Object.entries(nextAppFiles()).map(([file, content]) => [
        `apps/web/${file}`,
        content,
      ])
    ),
    "package.json": { name: "root" },
    "pnpm-lock.yaml": "lockfileVersion: '9.0'\n",
    "pnpm-workspace.yaml": "packages:\n  - apps/*\n",
  });

describe(runAdd, () => {
  let registry: RegistryServer;
  let options: Omit<AddOptions, "cwd">;

  beforeAll(async () => {
    registry = await startRegistryServer();
    options = {
      interactive: false,
      overwrite: false,
      registry: registry.url,
      silent: true,
    };
  });

  afterAll(async () => {
    await registry.close();
  });

  it("installs items and their registry dependencies without a config file", async () => {
    const cwd = await createFixture(nextAppFiles());

    await runAdd(["button", "use-toggle"], { ...options, cwd });

    expect(
      existsSync(path.join(cwd, "src/components/ui/button.tsx"))
    ).toBeTruthy();
    expect(
      existsSync(path.join(cwd, "src/components/ui/loading.tsx"))
    ).toBeTruthy();
    expect(existsSync(path.join(cwd, "src/hooks/use-toggle.ts"))).toBeTruthy();
    expect(existsSync(path.join(cwd, "components.json"))).toBeFalsy();
  });

  it("rewrites registry imports to the project alias", async () => {
    const cwd = await createFixture(nextAppFiles());

    await runAdd(["beam"], { ...options, cwd });

    await expect(
      read(cwd, "src/components/marketing/beam.tsx")
    ).resolves.toContain('from "@/components/ui/button"');
    await expect(read(cwd, "src/components/ui/button.tsx")).resolves.toContain(
      'from "./loading"'
    );
  });

  it("merges theme variables and keyframes into the Tailwind CSS file", async () => {
    const cwd = await createFixture(nextAppFiles());

    await runAdd(["beam"], { ...options, cwd });

    const css = await read(cwd, "src/styles/globals.css");

    expect(css).toContain("--animate-beam: beam 2s linear infinite");
    expect(css).toContain("@keyframes beam");
  });

  it("puts pages into the app directory under src", async () => {
    const cwd = await createFixture(nextAppFiles());

    await runAdd(["login-01"], { ...options, cwd });

    await expect(read(cwd, "src/app/login/page.tsx")).resolves.toContain(
      'from "@/components/login-01/login-form"'
    );
  });

  it("keeps existing files unless overwrite is set", async () => {
    const cwd = await createFixture(
      nextAppFiles({ "src/hooks/use-toggle.ts": "// mine\n" })
    );

    await runAdd(["use-toggle"], { ...options, cwd });

    await expect(read(cwd, "src/hooks/use-toggle.ts")).resolves.toBe(
      "// mine\n"
    );

    await runAdd(["use-toggle"], { ...options, cwd, overwrite: true });

    await expect(read(cwd, "src/hooks/use-toggle.ts")).resolves.toContain(
      "useToggle"
    );
  });

  it("requires item names without a terminal", async () => {
    const cwd = await createFixture(nextAppFiles());

    await expect(runAdd([], { ...options, cwd })).rejects.toThrow(
      "Name the components to add"
    );
  });

  describe("in a monorepo", () => {
    it("asks for the workspace and lists the --cwd options", async () => {
      const cwd = await monorepo();

      const install = runAdd(["button"], { ...options, cwd });

      await expect(install).rejects.toThrow("monorepo root");
      await expect(install).rejects.toHaveProperty(
        "hint",
        expect.stringContaining("--cwd apps/web")
      );
    });

    it("installs into the workspace passed with --cwd", async () => {
      const root = await monorepo();
      const cwd = path.join(root, "apps/web");

      await runAdd(["button"], { ...options, cwd });

      expect(
        existsSync(path.join(cwd, "src/components/ui/button.tsx"))
      ).toBeTruthy();
    });
  });
});

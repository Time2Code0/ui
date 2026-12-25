import type { CreateOptions } from "./create";

import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { x } from "tinyexec";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createFixture } from "../../test/helpers/project.fixture";
import { readJsonObject } from "../utils/json";
import { runCreate } from "./create";

const options: Omit<CreateOptions, "cwd"> = {
  git: false,
  install: false,
  interactive: false,
};

const templateFiles = async () =>
  await createFixture({
    ".next/cache.json": "{}",
    "node_modules/pkg/index.js": "",
    "package.json": {
      name: "next-starter-template",
      packageManager: "pnpm@10.33.4",
    },
    "pnpm-workspace.yaml": "ignoredBuiltDependencies:\n  - sharp\n",
    "src/app/page.tsx": "export default function Page() {}\n",
  });

const readPackageJson = async (dir: string) =>
  await readJsonObject(path.join(dir, "package.json"));

describe(runCreate, () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("copies a local template and names the project", async () => {
    vi.stubEnv("TIME2CODE_TEMPLATE_DIR", await templateFiles());
    const cwd = await createFixture({});

    const result = await runCreate("my-app", {
      ...options,
      cwd,
      packageManager: "pnpm",
    });

    expect(result).toMatchObject({
      projectPath: path.join(cwd, "my-app"),
      template: "next",
    });
    await expect(readPackageJson(result.projectPath)).resolves.toStrictEqual({
      name: "my-app",
      packageManager: "pnpm@10.33.4",
    });
    expect(
      existsSync(path.join(result.projectPath, "src/app/page.tsx"))
    ).toBeTruthy();
    expect(
      existsSync(path.join(result.projectPath, "node_modules"))
    ).toBeFalsy();
    expect(existsSync(path.join(result.projectPath, ".next"))).toBeFalsy();
  });

  it("drops pnpm files for other package managers", async () => {
    vi.stubEnv("TIME2CODE_TEMPLATE_DIR", await templateFiles());
    const cwd = await createFixture({});

    const { projectPath } = await runCreate("npm-app", {
      ...options,
      cwd,
      packageManager: "npm",
    });

    const packageJson = await readPackageJson(projectPath);

    expect(packageJson.packageManager).toBeUndefined();
    expect(
      existsSync(path.join(projectPath, "pnpm-workspace.yaml"))
    ).toBeFalsy();
  });

  it("clones the template repository without its history", async () => {
    const repo = await createFixture({
      "package.json": { name: "next-starter-template" },
      "src/app/page.tsx": "export default function Page() {}\n",
    });

    const git = (args: string[]) =>
      x("git", args, { nodeOptions: { cwd: repo }, throwOnError: true });

    await git(["init", "--quiet"]);
    await git(["add", "-A"]);
    await git([
      "-c",
      "user.name=test",
      "-c",
      "user.email=test@example.com",
      "commit",
      "--quiet",
      "-m",
      "init",
    ]);
    vi.stubEnv("TIME2CODE_TEMPLATE_DIR", "");
    vi.stubEnv("TIME2CODE_TEMPLATE_REPO", pathToFileURL(repo).href);
    const cwd = await createFixture({});

    const { projectPath } = await runCreate("cloned", {
      ...options,
      cwd,
      packageManager: "pnpm",
    });

    await expect(readPackageJson(projectPath)).resolves.toStrictEqual({
      name: "cloned",
    });
    expect(existsSync(path.join(projectPath, "src/app/page.tsx"))).toBeTruthy();
    expect(existsSync(path.join(projectPath, ".git"))).toBeFalsy();
  });

  it("removes the project directory when cloning fails", async () => {
    vi.stubEnv("TIME2CODE_TEMPLATE_DIR", "");
    vi.stubEnv(
      "TIME2CODE_TEMPLATE_REPO",
      pathToFileURL(path.join(await createFixture({}), "missing")).href
    );
    const cwd = await createFixture({});

    await expect(runCreate("app", { ...options, cwd })).rejects.toThrow(
      "Could not clone the template"
    );
    expect(existsSync(path.join(cwd, "app"))).toBeFalsy();
  });

  it("rejects invalid names, unknown templates and non-empty directories", async () => {
    vi.stubEnv("TIME2CODE_TEMPLATE_DIR", await templateFiles());
    const cwd = await createFixture({ "taken/file.txt": "" });

    await expect(runCreate("My App", { ...options, cwd })).rejects.toThrow(
      "Invalid project name"
    );
    await expect(
      runCreate("app", { ...options, cwd, template: "astro" })
    ).rejects.toThrow('Unknown template "astro"');
    await expect(runCreate("taken", { ...options, cwd })).rejects.toThrow(
      "is not empty"
    );
    await expect(runCreate(undefined, { ...options, cwd })).rejects.toThrow(
      "Name the project"
    );
  });
});

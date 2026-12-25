"use client";

import type { TabsTab } from "@base-ui/react";
import type { Cli, PackageManager } from "@/hooks/use-config";

import { useCallback } from "react";

import {
  CodeBlockTab,
  CodeBlockTabs,
  CodeBlockTabsList,
  CodeBlockTabsTrigger,
} from "@/components/codeblock";
import {
  clis,
  getAddCommand,
  packageManagers,
  PM_ADD_COMMANDS,
  PM_EXECUTE_COMMANDS,
  useConfig,
} from "@/hooks/use-config";
import { RadioGroupPrimitive, RadioPrimitive } from "@/registry/ui/radio-group";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/registry/ui/segmented-control";
import { Separator } from "@/registry/ui/separator";

import { DynamicCodeBlock } from "./dynamic-codeblock.client";

type PackageManagerTabsProps = { className?: string } & (
  | {
      /** an `npx …` or `npm …` command, translated for each package manager */
      command: string;
      items?: never;
    }
  | {
      /** registry items to add, with the CLI the reader picked */
      items: string[];
      command?: never;
    }
);

export function PackageManagerTabs({
  className,
  command,
  items,
}: PackageManagerTabsProps) {
  const [config, setConfig] = useConfig();

  const handlePackageManagerChange = useCallback(
    (value: TabsTab.Value) => {
      const packageManager = packageManagers.find((name) => name === value);

      if (packageManager) {
        setConfig({ ...config, packageManager });
      }
    },
    [config, setConfig]
  );

  const handleCliChange = useCallback(
    (cli: Cli) => {
      setConfig({ ...config, cli });
    },
    [config, setConfig]
  );

  const isExecute = command?.startsWith("npx ");
  const isAdd = command?.startsWith("npm ");

  if (command !== undefined && !(isExecute === true || isAdd === true)) {
    throw new Error(`"${command}" is not a valid command!`);
  }

  const getCode = (packageManager: PackageManager) => {
    if (items) {
      return getAddCommand({ cli: config.cli, packageManager }, items);
    }

    const commands = isExecute === true ? PM_EXECUTE_COMMANDS : PM_ADD_COMMANDS;

    return `${commands[packageManager]} ${command?.slice(4)}`;
  };

  const cliToggle = items ? (
    <>
      <SegmentedControl
        aria-label="CLI"
        // oxlint-disable-next-line shadcn/no-restyle, outtrue/layout-only-classname -- it sits on a bar with the same background, so its own padding would push it off the edge
        className="p-0"
        render={
          <RadioGroupPrimitive
            onValueChange={handleCliChange}
            value={config.cli}
          />
        }
        size="sm"
      >
        {clis.map((cli) => (
          <SegmentedControlItem
            // oxlint-disable-next-line shadcn/no-restyle, outtrue/layout-only-classname -- matches the package manager tabs next to it
            className="h-7 px-2 font-mono text-2sm font-normal"
            key={cli}
            render={<RadioPrimitive.Root value={cli} />}
          >
            {cli}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <Separator className="h-4" orientation="vertical" />
    </>
  ) : null;

  return (
    <CodeBlockTabs
      className={className}
      onValueChange={handlePackageManagerChange}
      value={config.packageManager}
    >
      <CodeBlockTabsList prefix={cliToggle}>
        {packageManagers.map((packageManager) => (
          <CodeBlockTabsTrigger key={packageManager} value={packageManager}>
            {packageManager}
          </CodeBlockTabsTrigger>
        ))}
      </CodeBlockTabsList>

      {packageManagers.map((packageManager) => (
        <CodeBlockTab key={packageManager} value={packageManager}>
          <DynamicCodeBlock
            code={getCode(packageManager)}
            codeblock={{ className: "my-0" }}
            lang="bash"
          />
        </CodeBlockTab>
      ))}
    </CodeBlockTabs>
  );
}

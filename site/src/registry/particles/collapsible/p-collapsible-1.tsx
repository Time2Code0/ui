import { ChevronDownIcon } from "@hugeicons/core-free-icons";

import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/registry/ui/collapsible";
import { Icon } from "@/registry/ui/icon";

export function Particle() {
  return (
    <Collapsible>
      <CollapsibleTrigger className="group inline-flex items-center gap-2 text-sm font-medium">
        Show recovery keys
        <Icon
          className="size-4 group-data-panel-open:rotate-180"
          icon={ChevronDownIcon}
        />
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <ul className="flex flex-col gap-1 py-2 text-sm text-foreground-muted">
          <li className="rounded-sm bg-background-muted px-2 py-1 font-mono">
            4829-1735-6621
          </li>
          <li className="rounded-sm bg-background-muted px-2 py-1 font-mono">
            9182-6407-5532
          </li>
          <li className="rounded-sm bg-background-muted px-2 py-1 font-mono">
            3051-7924-9018
          </li>
        </ul>
      </CollapsiblePanel>
    </Collapsible>
  );
}

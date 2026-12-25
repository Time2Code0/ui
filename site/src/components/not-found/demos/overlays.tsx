"use client";

import {
  Archive02Icon,
  Copy01Icon,
  Delete02Icon,
  PencilEdit02Icon,
  Share08Icon,
} from "@hugeicons/core-free-icons";
import { cn } from "cn";

import { Button } from "@/registry/ui/button";
import { Icon } from "@/registry/ui/icon";
import { Kbd } from "@/registry/ui/kbd";

function Surface({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("rounded-lg border bg-background text-sm", className)}
      {...props}
    />
  );
}

const backdrop = "absolute inset-0 bg-black/10 dark:bg-black/40";

function Item({
  children,
  className,
  icon,
  shortcut,
}: {
  children: React.ReactNode;
  className?: string;
  icon?: React.ComponentProps<typeof Icon>["icon"];
  shortcut?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-7 items-center gap-2 rounded-sm px-2 py-1",
        className
      )}
    >
      {icon ? <Icon className="size-4 opacity-80" icon={icon} /> : null}
      {children}
      {shortcut !== undefined && shortcut !== "" ? (
        <span className="ms-auto text-xs tracking-widest text-foreground-muted">
          {shortcut}
        </span>
      ) : null}
    </div>
  );
}

export function MenuDemo() {
  return (
    <Surface className="w-full p-1">
      <Item className="bg-accent" icon={PencilEdit02Icon}>
        Rename
      </Item>
      <Item icon={Copy01Icon}>Duplicate</Item>
      <Item icon={Share08Icon}>Share</Item>
      <Item icon={Archive02Icon}>Archive</Item>
      <div className="mx-2 my-1 h-px bg-foreground/10" />
      <Item className="text-destructive-foreground" icon={Delete02Icon}>
        Delete
      </Item>
    </Surface>
  );
}

export function ContextMenuDemo() {
  return (
    <Surface className="w-full p-1">
      <Item shortcut="⌘[">Back</Item>
      <Item className="opacity-50" shortcut="⌘]">
        Forward
      </Item>
      <Item className="bg-accent" shortcut="⌘R">
        Reload
      </Item>
      <div className="mx-2 my-1 h-px bg-foreground/10" />
      <Item shortcut="⌘S">Save as</Item>
      <Item shortcut="⌘P">Print</Item>
    </Surface>
  );
}

export function DialogDemo() {
  return (
    <>
      <div className={backdrop} />
      <Surface className="relative w-full max-w-80 overflow-hidden rounded-2xl">
        <div className="flex flex-col gap-2 p-5">
          <p className="text-lg leading-none font-semibold">Invite teammates</p>
          <p className="text-pretty text-foreground-muted">
            They get access as soon as they accept.
          </p>
        </div>
        <div className="flex justify-end gap-2 border-t bg-background-muted px-5 py-3">
          <Button variant="ghost">Cancel</Button>
          <Button>Send invites</Button>
        </div>
      </Surface>
    </>
  );
}

export function AlertDialogDemo() {
  return (
    <>
      <div className={backdrop} />
      <Surface className="relative w-full max-w-80 overflow-hidden rounded-2xl">
        <div className="flex flex-col gap-2 p-5">
          <p className="text-lg leading-none font-semibold">Delete project?</p>
          <p className="text-pretty text-foreground-muted">
            All 12 deployments go with it. This can’t be undone.
          </p>
        </div>
        <div className="flex justify-end gap-2 border-t bg-background-muted px-5 py-3">
          <Button variant="ghost">Cancel</Button>
          <Button variant="destructive">Delete project</Button>
        </div>
      </Surface>
    </>
  );
}

export function SheetDemo() {
  return (
    <>
      <div className={backdrop} />
      <div className="absolute inset-y-0 end-0 flex w-3/5 flex-col border-s bg-background text-sm">
        <div className="flex flex-col gap-1.5 p-4">
          <p className="text-base leading-none font-semibold">Notifications</p>
          <p className="text-foreground-muted">3 unread</p>
        </div>
        <div className="flex flex-col gap-3 px-4">
          {["Build finished", "New comment", "Invoice paid"].map((title) => (
            <div className="flex items-center gap-2" key={title}>
              <span className="size-1.5 rounded-full bg-info" />
              {title}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export function DrawerDemo() {
  return (
    <>
      <div className={backdrop} />
      <div className="absolute inset-x-6 bottom-0 flex flex-col items-center gap-4 rounded-t-2xl border border-b-0 bg-background px-5 pt-3 pb-5 text-center text-sm">
        <span className="h-1 w-10 rounded-full bg-foreground/15" />
        <div className="flex flex-col gap-2">
          <p className="text-lg leading-none font-semibold">Move to folder</p>
          <p className="text-pretty text-foreground-muted">
            Swipe down to leave it where it is.
          </p>
        </div>
        <Button className="w-full">Move</Button>
      </div>
    </>
  );
}

export function PopoverDemo() {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <Surface className="flex w-64 flex-col gap-3 px-3.5 py-3">
        <div className="flex flex-col gap-1.5">
          <p className="text-base leading-none font-semibold">Share feedback</p>
          <p className="text-pretty text-foreground-muted">
            Tell us what would make this better.
          </p>
        </div>
        <Button className="w-full" size="sm">
          Write a note
        </Button>
      </Surface>
      <Button data-pressed="" variant="outline">
        Feedback
      </Button>
    </div>
  );
}

export function PreviewCardDemo() {
  return (
    <div className="flex flex-col items-center gap-2 text-sm">
      <Surface className="flex w-68 flex-col gap-3 p-4">
        <div className="flex flex-col gap-1">
          <p className="font-medium">time2code/ui</p>
          <p className="text-pretty text-foreground-muted">
            Components for apps and the sites that sell them.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-foreground-muted">
          {/* oxlint-disable-next-line shadcn/no-raw-colors -- stands in for a blue logo or status color */}
          <span className="size-2 rounded-full bg-blue-500" />
          TypeScript
        </div>
      </Surface>
      <span className="underline underline-offset-4">ui.time2code.dev</span>
    </div>
  );
}

export function TooltipDemo() {
  return (
    <div className="flex flex-col items-center gap-2.5">
      <Surface className="relative flex items-center gap-1.5 rounded-md px-2 py-1 text-xs">
        Copy link <Kbd>C</Kbd>
        {/* oxlint-disable-next-line outtrue/no-raw-values -- half the diagonal of the arrow, so it covers the border */}
        <span className="absolute -bottom-[4.5px] left-1/2 size-2 -translate-x-1/2 rotate-45 border-e border-b bg-background" />
      </Surface>
      <Button
        aria-label="Copy link"
        data-pressed=""
        size="icon-sm"
        variant="outline"
      >
        <Icon icon={Copy01Icon} />
      </Button>
    </div>
  );
}

export function ToastDemo() {
  return (
    <Surface className="flex w-full items-center justify-between gap-3 px-3.5 py-3">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium">Project archived</p>
        <p className="text-pretty text-foreground-muted">
          Find it under Archive.
        </p>
      </div>
      <Button size="xs">Undo</Button>
    </Surface>
  );
}

const suggestions = ["Apple", "Apricot", "Avocado"];

export function AutocompletePopup() {
  return (
    <Surface className="p-1">
      {suggestions.map((name, index) => (
        <Item className={cn(index === 0 && "bg-accent")} key={name}>
          {name}
        </Item>
      ))}
    </Surface>
  );
}

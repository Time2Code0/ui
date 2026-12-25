"use client";

import { createElement, useState } from "react";

import {
  ArrowDown01Icon,
  Calendar03Icon,
  CommandIcon,
  Files01Icon,
  Folder01Icon,
  Home01Icon,
  InboxIcon,
  MoreHorizontalIcon,
  PlusSignIcon,
  Search01Icon,
  Settings01Icon,
  TextBoldIcon,
  TextItalicIcon,
  TextUnderlineIcon,
} from "@hugeicons/core-free-icons";

import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@/registry/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "@/registry/ui/alert";
import { Autocomplete, AutocompleteInput } from "@/registry/ui/autocomplete";
import { Avatar, AvatarFallback } from "@/registry/ui/avatar";
import { Badge } from "@/registry/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/registry/ui/breadcrumb";
import { Button } from "@/registry/ui/button";
import { Calendar } from "@/registry/ui/calendar";
import {
  Card,
  CardDescription,
  CardHeader,
  CardPanel,
  CardTitle,
} from "@/registry/ui/card";
import { Checkbox } from "@/registry/ui/checkbox";
import { CheckboxGroup } from "@/registry/ui/checkbox-group";
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@/registry/ui/collapsible";
import { ColorPicker, ColorPickerPanel } from "@/registry/ui/color-picker";
import { Combobox, ComboboxInput } from "@/registry/ui/combobox";
import {
  Command,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPanel,
  CommandShortcut,
} from "@/registry/ui/command";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/registry/ui/empty";
import { Field, FieldDescription, FieldLabel } from "@/registry/ui/field";
import { Fieldset, FieldsetLegend } from "@/registry/ui/fieldset";
import { Form } from "@/registry/ui/form-baseui";
import { Group, GroupSeparator } from "@/registry/ui/group";
import { Icon } from "@/registry/ui/icon";
import { Input } from "@/registry/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/registry/ui/input-group";
import { Kbd, KbdGroup } from "@/registry/ui/kbd";
import { Label } from "@/registry/ui/label";
import { Spinner } from "@/registry/ui/loading";
import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue,
} from "@/registry/ui/meter";
import { MiddleTruncate } from "@/registry/ui/middle-truncate";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/registry/ui/number-field";
import { OTPField, OTPFieldInput } from "@/registry/ui/otp-field";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/registry/ui/pagination";
import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@/registry/ui/progress";
import { Radio, RadioGroup } from "@/registry/ui/radio-group";
import { ScrollArea } from "@/registry/ui/scroll-area";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/registry/ui/segmented-control";
import { SelectButton } from "@/registry/ui/select";
import { Separator } from "@/registry/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/registry/ui/sidebar";
import { Skeleton } from "@/registry/ui/skeleton";
import { Slider } from "@/registry/ui/slider";
import { Switch } from "@/registry/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/registry/ui/table";
import { Tabs, TabsList, TabsTab } from "@/registry/ui/tabs";
import { Textarea } from "@/registry/ui/textarea";
import { Toggle } from "@/registry/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/registry/ui/toggle-group";

import {
  AlertDialogDemo,
  AutocompletePopup,
  ContextMenuDemo,
  DialogDemo,
  DrawerDemo,
  MenuDemo,
  PopoverDemo,
  PreviewCardDemo,
  SheetDemo,
  ToastDemo,
  TooltipDemo,
} from "./overlays";

function AccordionDemo() {
  return (
    <Accordion className="w-full self-start" defaultValue={["license"]}>
      <AccordionItem value="license">
        <AccordionTrigger>Can I use it at work?</AccordionTrigger>
        <AccordionPanel>
          Yes. Everything is open source under the MIT license.
        </AccordionPanel>
      </AccordionItem>
      <AccordionItem value="shadcn">
        <AccordionTrigger>Does it work with shadcn?</AccordionTrigger>
        <AccordionPanel>It does.</AccordionPanel>
      </AccordionItem>
      <AccordionItem value="tailwind">
        <AccordionTrigger>Which Tailwind version?</AccordionTrigger>
        <AccordionPanel>Version 4.</AccordionPanel>
      </AccordionItem>
    </Accordion>
  );
}

function AlertDemo() {
  return (
    <Alert>
      <AlertTitle>Scheduled maintenance</AlertTitle>
      <AlertDescription>Back on Sunday at 6:00 AM.</AlertDescription>
    </Alert>
  );
}

const fruits = ["Apple", "Apricot", "Avocado"];

function AutocompleteDemo() {
  return (
    <div className="flex w-full max-w-72 flex-col gap-1">
      <Autocomplete defaultValue="A" items={fruits}>
        <AutocompleteInput aria-label="Fruit" />
      </Autocomplete>
      <AutocompletePopup />
    </div>
  );
}

function AvatarDemo() {
  return (
    <Avatar className="[--avatar-size:--spacing(12)]">
      <AvatarFallback>LN</AvatarFallback>
    </Avatar>
  );
}

function BreadcrumbDemo() {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink>Home</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink>Projects</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>Checkout</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

function CalendarDemo() {
  const [selected, setSelected] = useState<Date | undefined>(() => new Date());

  return <Calendar mode="single" onSelect={setSelected} selected={selected} />;
}

function CardDemo() {
  return (
    <Card className="w-full max-w-80">
      <CardHeader>
        <CardTitle>Pro plan</CardTitle>
        <CardDescription>Renews on the first of the month.</CardDescription>
      </CardHeader>
      <CardPanel>
        <Button className="w-full" variant="outline">
          Manage plan
        </Button>
      </CardPanel>
    </Card>
  );
}

const frameworks = [
  { label: "Next.js", value: "next" },
  { label: "Vite", value: "vite" },
  { label: "Astro", value: "astro" },
];

function CheckboxGroupDemo() {
  return (
    <CheckboxGroup
      aria-label="Frameworks"
      className="gap-1.5"
      defaultValue={["next", "astro"]}
    >
      {frameworks.map(({ label, value }) => (
        <Label key={value}>
          <Checkbox value={value} />
          {label}
        </Label>
      ))}
    </CheckboxGroup>
  );
}

function RadioGroupDemo() {
  return (
    <RadioGroup aria-label="Framework" className="gap-1.5" defaultValue="next">
      {frameworks.map(({ label, value }) => (
        <Label key={value}>
          <Radio value={value} />
          {label}
        </Label>
      ))}
    </RadioGroup>
  );
}

function CollapsibleDemo() {
  return (
    <Collapsible className="w-full max-w-64 self-start" defaultOpen>
      <CollapsibleTrigger className="inline-flex items-center gap-2 text-sm font-medium">
        Recovery keys
        <Icon className="size-4 rotate-180" icon={ArrowDown01Icon} />
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <ul className="flex flex-col gap-1 py-2 font-mono text-sm text-foreground-muted">
          {["4829-1735-6621", "9182-6407-5532", "3051-7924-9018"].map((key) => (
            <li className="rounded-sm bg-background-muted px-2 py-1" key={key}>
              {key}
            </li>
          ))}
        </ul>
      </CollapsiblePanel>
    </Collapsible>
  );
}

const swatches = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
];

function ColorPickerDemo() {
  return (
    <div className="w-full max-w-80">
      <ColorPicker
        alpha
        aria-label="Fill color"
        defaultValue="#6366f1"
        swatches={swatches}
      >
        <ColorPickerPanel />
      </ColorPicker>
    </div>
  );
}

function ComboboxDemo() {
  return (
    <div className="w-full max-w-72">
      <Combobox defaultValue="Avocado" items={fruits}>
        <ComboboxInput aria-label="Fruit" />
      </Combobox>
    </div>
  );
}

const commands = [
  { icon: PlusSignIcon, label: "New project", shortcut: "⌘N" },
  { icon: Search01Icon, label: "Find file", shortcut: "⌘P" },
  { icon: Folder01Icon, label: "Open folder", shortcut: "⌘O" },
  { icon: Settings01Icon, label: "Settings", shortcut: "⌘," },
];

function CommandDemo() {
  return (
    <div className="absolute inset-0 flex flex-col bg-background-muted">
      <Command items={commands}>
        <CommandInput
          aria-label="Command"
          autoFocus={false}
          placeholder="Search for commands…"
        />
        <CommandPanel className="mx-0 flex-1">
          <CommandList>
            <CommandGroup items={commands}>
              <CommandGroupLabel>Suggestions</CommandGroupLabel>
              {commands.map((command) => (
                <CommandItem
                  // oxlint-disable-next-line shadcn/no-restyle -- the same space the icon has in the command menu
                  className="gap-2"
                  key={command.label}
                  value={command}
                >
                  <Icon icon={command.icon} />
                  <span className="flex-1">{command.label}</span>
                  <CommandShortcut>{command.shortcut}</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </CommandPanel>
      </Command>
    </div>
  );
}

function DatePickerDemo() {
  return (
    <Button className="w-full max-w-64 justify-start" variant="outline">
      <Icon icon={Calendar03Icon} />
      Pick a date
    </Button>
  );
}

function EmptyDemo() {
  return (
    <Empty className="p-0">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon icon={InboxIcon} />
        </EmptyMedia>
        <EmptyTitle>No messages yet</EmptyTitle>
        <EmptyDescription>Replies to your posts land here.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button size="sm">Write a post</Button>
      </EmptyContent>
    </Empty>
  );
}

function FieldDemo() {
  return (
    <Field className="w-full max-w-72">
      <FieldLabel>Name</FieldLabel>
      <Input placeholder="Lea Novak" />
      <FieldDescription>Visible on your profile</FieldDescription>
    </Field>
  );
}

function FieldsetDemo() {
  return (
    <Fieldset className="flex w-full max-w-80 flex-col gap-5">
      <FieldsetLegend>Billing details</FieldsetLegend>
      <Field>
        <FieldLabel>Company</FieldLabel>
        <Input placeholder="Acme Inc" />
        <FieldDescription>The name on your invoices</FieldDescription>
      </Field>
      <Field>
        <FieldLabel>Tax ID</FieldLabel>
        <Input placeholder="DE123456789" />
      </Field>
    </Fieldset>
  );
}

function FormDemo() {
  return (
    <Form className="flex w-full max-w-64 flex-col gap-4">
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input placeholder="you@example.com" type="email" />
      </Field>
      <Button>Subscribe</Button>
    </Form>
  );
}

function GroupDemo() {
  return (
    <Group aria-label="File actions">
      <Button variant="outline">
        <Icon icon={Files01Icon} />
        Files
      </Button>
      <GroupSeparator />
      <Button variant="outline">
        <Icon icon={Folder01Icon} />
        Folders
      </Button>
      <GroupSeparator />
      <Button aria-label="More" size="icon" variant="outline">
        <Icon icon={MoreHorizontalIcon} />
      </Button>
    </Group>
  );
}

function InputDemo() {
  return (
    <Input
      aria-label="Email"
      className="max-w-72"
      placeholder="you@example.com"
    />
  );
}

function InputGroupDemo() {
  return (
    <InputGroup className="max-w-72">
      <InputGroupInput aria-label="Search" placeholder="Search" />
      <InputGroupAddon>
        <Icon icon={Search01Icon} />
      </InputGroupAddon>
      <InputGroupAddon align="inline-end">
        <Kbd>⌘K</Kbd>
      </InputGroupAddon>
    </InputGroup>
  );
}

function KbdDemo() {
  return (
    <KbdGroup>
      <Kbd>⌘</Kbd>
      <Kbd>Shift</Kbd>
      <Kbd>P</Kbd>
    </KbdGroup>
  );
}

function LinkDemo() {
  return (
    <span className="text-sm underline underline-offset-4">
      Read the changelog
    </span>
  );
}

function MeterDemo() {
  return (
    <Meter className="max-w-72" value={75}>
      <div className="flex items-center justify-between gap-2">
        <MeterLabel>Storage</MeterLabel>
        <MeterValue />
      </div>
      <MeterTrack>
        <MeterIndicator />
      </MeterTrack>
    </Meter>
  );
}

function MiddleTruncateDemo() {
  return (
    <div className="w-56 rounded-lg border bg-background-muted px-3 py-1.5 font-mono text-sm">
      <MiddleTruncate value="feature/redesign-dashboard-navigation-with-sidebar" />
    </div>
  );
}

function NumberFieldDemo() {
  return (
    <NumberField aria-label="Seats" defaultValue={4}>
      <NumberFieldGroup>
        <NumberFieldDecrement />
        <NumberFieldInput />
        <NumberFieldIncrement />
      </NumberFieldGroup>
    </NumberField>
  );
}

const otpSlots = ["one", "two", "three", "four", "five", "six"];

function OtpFieldDemo() {
  return (
    <OTPField
      aria-label="One-time password"
      defaultValue="482"
      length={otpSlots.length}
    >
      {otpSlots.map((slot) => (
        <OTPFieldInput key={slot} />
      ))}
    </OTPField>
  );
}

function PaginationDemo() {
  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious />
        </PaginationItem>
        <PaginationItem>
          <PaginationLink isActive>1</PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationLink>2</PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationEllipsis />
        </PaginationItem>
        <PaginationItem>
          <PaginationNext />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

function ProgressDemo() {
  return (
    <Progress className="max-w-72" value={64}>
      <div className="flex items-center justify-between gap-2">
        <ProgressLabel>Uploading</ProgressLabel>
        <ProgressValue />
      </div>
      <ProgressTrack>
        <ProgressIndicator />
      </ProgressTrack>
    </Progress>
  );
}

const versions = Array.from({ length: 12 }, (_, index) => `v1.${12 - index}.0`);

function ScrollAreaDemo() {
  return (
    <ScrollArea className="h-full rounded-lg border">
      <div className="flex flex-col gap-1.5 px-4 py-3 text-sm">
        <p className="font-medium">Releases</p>
        {versions.map((version) => (
          <p className="text-foreground-muted tabular-nums" key={version}>
            {version}
          </p>
        ))}
      </div>
    </ScrollArea>
  );
}

function SegmentedControlDemo() {
  return (
    <SegmentedControl aria-label="Period">
      <SegmentedControlItem aria-current="page">Day</SegmentedControlItem>
      <SegmentedControlItem>Week</SegmentedControlItem>
      <SegmentedControlItem>Month</SegmentedControlItem>
    </SegmentedControl>
  );
}

function SeparatorDemo() {
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="font-medium">time2code/ui</p>
      <Separator />
      <div className="flex h-5 items-center gap-4 text-foreground-muted">
        <span>Docs</span>
        <Separator orientation="vertical" />
        <span>Blocks</span>
        <Separator orientation="vertical" />
        <span>Charts</span>
      </div>
    </div>
  );
}

const sidebarItems = [
  { icon: Home01Icon, title: "Home" },
  { icon: InboxIcon, title: "Inbox" },
  { icon: Calendar03Icon, title: "Calendar" },
  { icon: Settings01Icon, title: "Settings" },
];

function SidebarDemo() {
  return (
    <div className="absolute inset-0 flex bg-background-muted">
      <SidebarProvider className="min-h-0">
        <div className="border-e">
          <Sidebar className="w-52" collapsible="none">
            <SidebarHeader>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton size="lg">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-foreground text-background">
                      <Icon icon={CommandIcon} />
                    </div>
                    <span className="font-semibold">Acme Inc</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarHeader>
            <SidebarContent>
              <SidebarGroup>
                <SidebarGroupLabel>Workspace</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {sidebarItems.map(({ icon, title }, index) => (
                      <SidebarMenuItem key={title}>
                        <SidebarMenuButton isActive={index === 0}>
                          <Icon icon={icon} />
                          <span>{title}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </SidebarContent>
          </Sidebar>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
          <div className="h-20 rounded-lg bg-foreground/5" />
          <div className="flex-1 rounded-lg bg-foreground/5" />
        </div>
      </SidebarProvider>
    </div>
  );
}

function SkeletonDemo() {
  return (
    <div className="flex w-full max-w-64 items-center gap-3">
      <Skeleton className="size-10 shrink-0 rounded-full" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-2/3" />
      </div>
    </div>
  );
}

const projects = [
  {
    budget: "$12,500",
    name: "Website redesign",
    status: "Paid",
    tone: "success",
  },
  { budget: "$8,750", name: "Mobile app", status: "Unpaid", tone: "secondary" },
  {
    budget: "$5,200",
    name: "API integration",
    status: "Pending",
    tone: "warning",
  },
] as const;

function TableDemo() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Project</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-end">Budget</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {projects.map(({ budget, name, status, tone }) => (
          <TableRow key={name}>
            <TableCell className="font-medium">{name}</TableCell>
            <TableCell>
              <Badge variant={tone}>{status}</Badge>
            </TableCell>
            <TableCell className="text-end tabular-nums">{budget}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function TabsDemo() {
  return (
    <Tabs defaultValue="overview">
      <TabsList>
        <TabsTab value="overview">Overview</TabsTab>
        <TabsTab value="activity">Activity</TabsTab>
        <TabsTab value="settings">Settings</TabsTab>
      </TabsList>
    </Tabs>
  );
}

function TextareaDemo() {
  return (
    <Textarea
      aria-label="Message"
      className="max-w-80 resize-none"
      placeholder="Write a message…"
      rows={2}
    />
  );
}

function ToggleGroupDemo() {
  return (
    <ToggleGroup aria-label="Text style" defaultValue={["bold"]}>
      <ToggleGroupItem aria-label="Bold" value="bold">
        <Icon icon={TextBoldIcon} />
      </ToggleGroupItem>
      <ToggleGroupItem aria-label="Italic" value="italic">
        <Icon icon={TextItalicIcon} />
      </ToggleGroupItem>
      <ToggleGroupItem aria-label="Underline" value="underline">
        <Icon icon={TextUnderlineIcon} />
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

const demos = new Map<string, React.ComponentType>(
  Object.entries({
    accordion: AccordionDemo,
    alert: AlertDemo,
    "alert-dialog": AlertDialogDemo,
    autocomplete: AutocompleteDemo,
    avatar: AvatarDemo,
    badge: () => <Badge>Beta</Badge>,
    breadcrumb: BreadcrumbDemo,
    button: () => <Button>Button</Button>,
    calendar: CalendarDemo,
    card: CardDemo,
    checkbox: () => (
      <Label>
        <Checkbox defaultChecked />
        Remember me
      </Label>
    ),
    "checkbox-group": CheckboxGroupDemo,
    collapsible: CollapsibleDemo,
    "color-picker": ColorPickerDemo,
    combobox: ComboboxDemo,
    command: CommandDemo,
    "context-menu": ContextMenuDemo,
    "date-picker": DatePickerDemo,
    dialog: DialogDemo,
    drawer: DrawerDemo,
    empty: EmptyDemo,
    field: FieldDemo,
    fieldset: FieldsetDemo,
    form: FormDemo,
    group: GroupDemo,
    input: InputDemo,
    "input-group": InputGroupDemo,
    kbd: KbdDemo,
    link: LinkDemo,
    loading: () => <Spinner className="size-5" />,
    menu: MenuDemo,
    meter: MeterDemo,
    "middle-truncate": MiddleTruncateDemo,
    "number-field": NumberFieldDemo,
    "otp-field": OtpFieldDemo,
    pagination: PaginationDemo,
    popover: PopoverDemo,
    "preview-card": PreviewCardDemo,
    progress: ProgressDemo,
    "radio-group": RadioGroupDemo,
    "scroll-area": ScrollAreaDemo,
    "segmented-control": SegmentedControlDemo,
    select: () => <SelectButton className="w-full">Next.js</SelectButton>,
    separator: SeparatorDemo,
    sheet: SheetDemo,
    sidebar: SidebarDemo,
    skeleton: SkeletonDemo,
    slider: () => (
      <Slider aria-label="Volume" className="max-w-72" defaultValue={40} />
    ),
    switch: () => <Switch aria-label="Notifications" defaultChecked />,
    table: TableDemo,
    tabs: TabsDemo,
    textarea: TextareaDemo,
    toast: ToastDemo,
    toggle: () => (
      <Toggle aria-label="Bold" defaultPressed variant="outline">
        <Icon icon={TextBoldIcon} />
      </Toggle>
    ),
    "toggle-group": ToggleGroupDemo,
    tooltip: TooltipDemo,
  })
);

export function UiDemo({ slug }: { slug: string }) {
  const Demo = demos.get(slug);

  return Demo ? createElement(Demo) : null;
}

"use client";

import type { Variants } from "motion/react";
import type {
  ColorPalette,
  ColorPaletteColors,
  ColorPaletteMode,
  ColorPaletteVarName,
} from "@/lib/color-theme";

import { useCallback, useMemo, useState } from "react";

import {
  ChevronLeftIcon,
  DashboardSquareEditIcon,
  Refresh01Icon,
  SourceCodeSquareIcon,
  Tick01Icon,
} from "@hugeicons/core-free-icons";
import { cn } from "cn";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import {
  COLOR_PALETTE_VAR_LABELS,
  COLOR_PALETTE_VAR_NAMES,
  COLOR_PALETTES,
  CUSTOM_COLOR_PALETTE_ID,
} from "@/lib/color-theme";
import { AnimatedSizeContainer } from "@/registry/marketing/animated-size-container";
import { Button } from "@/registry/ui/button";
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerFields,
  ColorPickerPanel,
  ColorPickerSlider,
} from "@/registry/ui/color-picker";
import {
  Dialog,
  DialogCreateHandle,
  DialogDescription,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "@/registry/ui/dialog";
import { Icon } from "@/registry/ui/icon";
import { Popover, PopoverPopup, PopoverTrigger } from "@/registry/ui/popover";
import {
  Tooltip,
  TooltipPopup,
  TooltipProvider,
  TooltipTrigger,
} from "@/registry/ui/tooltip";

import { useColorTheme } from "./color-theme-provider";
import { DynamicCodeBlock } from "./dynamic-codeblock.client";

type ViewMode = "list" | "customize";

const viewVariants: Variants = {
  center: {
    filter: "blur(0px)",
    opacity: 1,
    transition: {
      duration: 0.2,
      ease: "easeInOut",
    },
    x: 0,
  },
  enter: ({ direction, reduce }: { direction: number; reduce: boolean }) => ({
    filter: reduce ? "blur(0px)" : "blur(2px)",
    opacity: 0,
    x: reduce ? 0 : direction * 24,
  }),
  exit: ({ direction, reduce }: { direction: number; reduce: boolean }) => ({
    filter: reduce ? "blur(0px)" : "blur(2px)",
    opacity: 0,
    transition: {
      duration: 0.2,
      ease: "easeInOut",
    },
    x: reduce ? 0 : direction * 24,
  }),
};

const STRIP_VARS = [
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
] as const;

function stripColors(palette: ColorPalette, mode: "light" | "dark") {
  const colors = palette[mode];

  return STRIP_VARS.map((name) => colors[name]);
}

export function ColorThemeScope(props: React.ComponentProps<"div">) {
  const { style: themeStyle } = useColorTheme();

  return <div {...props} style={{ ...props.style, ...themeStyle }} />;
}

function ColorPaletteStrip({
  colors,
  className,
  dotClassName,
}: {
  colors: readonly string[];
  className?: string;
  dotClassName?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center", className)}
    >
      {colors.map((color) => {
        const colorStyle: React.CSSProperties &
          Record<`--${string}`, string | number> = {
          "--background-color": color,
        };

        return (
          <span
            className={cn(
              // oxlint-disable-next-line outtrue/no-raw-values, shadcn/no-arbitrary-values -- 2px would close the gap between dots this small
              "size-2.5 rounded-full bg-(--background-color) ring-[1.5px] ring-background not-first:-ms-1",
              dotClassName
            )}
            key={color}
            style={colorStyle}
          />
        );
      })}
    </span>
  );
}

function PaletteOption({
  palette,
  mode,
  selected,
  onSelect,
}: {
  palette: ColorPalette;
  mode: ColorPaletteMode;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const handleClick = useCallback(() => {
    onSelect(palette.id);
  }, [onSelect, palette.id]);

  return (
    <Button
      aria-pressed={selected}
      onClick={handleClick}
      size="sm"
      variant="ghost"
    >
      <ColorPaletteStrip
        colors={stripColors(palette, mode)}
        dotClassName="ring-0 not-last:[mask-image:radial-gradient(circle_at_11px_50%,transparent_6.25px,#000_6.75px)]"
      />
      <span
        className={cn(
          "flex-1 truncate text-start text-xs",
          !selected && "text-foreground-muted"
        )}
      >
        {palette.name}
      </span>
      {selected ? <Icon icon={Tick01Icon} /> : null}
    </Button>
  );
}

function ColorPaletteSwatch({
  name,
  color,
  selected,
  onSelect,
}: {
  name: ColorPaletteVarName;
  color: string;
  selected: boolean;
  onSelect: (name: ColorPaletteVarName) => void;
}) {
  const handleClick = useCallback(() => {
    onSelect(name);
  }, [onSelect, name]);

  const colorStyle2: React.CSSProperties &
    Record<`--${string}`, string | number> = { "--background-color": color };

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          // oxlint-disable-next-line outtrue/no-rebuilt-primitives -- a color swatch, its background is the color it selects
          <button
            aria-label={COLOR_PALETTE_VAR_LABELS[name]}
            className={cn(
              "aspect-square w-full rounded-md border bg-(--background-color) transition-shadow outline-none focus-visible:ring-2 focus-visible:ring-foreground",
              selected &&
                "ring-2 ring-foreground ring-offset-2 ring-offset-background"
            )}
            onClick={handleClick}
            style={colorStyle2}
            type="button"
          />
        }
      />
      <TooltipPopup>{COLOR_PALETTE_VAR_LABELS[name]}</TooltipPopup>
    </Tooltip>
  );
}

function ColorPaletteEditor({
  colors,
  onPreview,
  onChange,
  className,
}: {
  colors: ColorPaletteColors;
  onPreview: (name: ColorPaletteVarName, value: string) => void;
  onChange: (name: ColorPaletteVarName, value: string) => void;
  className?: string;
}) {
  const [selected, setSelected] = useState<ColorPaletteVarName>("chart-1");
  const [draft, setDraft] = useState<string | null>(null);

  const handleSelect = useCallback((name: ColorPaletteVarName) => {
    setDraft(null);
    setSelected(name);
  }, []);

  const handleValueChange = useCallback(
    (value: string | null) => {
      if (value !== null && value !== "") {
        setDraft(value);
        onPreview(selected, value);
      }
    },
    [onPreview, selected]
  );

  const handleValueCommit = useCallback(
    (value: string | null) => {
      setDraft(null);

      if (value !== null && value !== "") {
        onChange(selected, value);
      }
    },
    [onChange, selected]
  );

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <fieldset className="grid grid-cols-6 gap-1.5">
        <legend className="sr-only">Palette color to edit</legend>

        <TooltipProvider>
          {COLOR_PALETTE_VAR_NAMES.map((name) => (
            <ColorPaletteSwatch
              color={colors[name]}
              key={name}
              name={name}
              onSelect={handleSelect}
              selected={name === selected}
            />
          ))}
        </TooltipProvider>
      </fieldset>

      <p className="flex items-center justify-between font-mono text-2xs text-foreground-muted">
        <span>--{selected}</span>
        <span>{COLOR_PALETTE_VAR_LABELS[selected]}</span>
      </p>

      <ColorPicker
        alpha
        aria-label={COLOR_PALETTE_VAR_LABELS[selected]}
        format="oklch"
        onValueChange={handleValueChange}
        onValueCommit={handleValueCommit}
        value={draft ?? colors[selected]}
      >
        <ColorPickerPanel>
          <ColorPickerArea className="h-32" />
          <ColorPickerSlider channel="hue" />
          <ColorPickerSlider channel="alpha" />
          <ColorPickerFields formats={["oklch"]} />
        </ColorPickerPanel>
      </ColorPicker>
    </div>
  );
}

const exportDialogHandle = DialogCreateHandle();

function cssBlock(selector: string, colors: ColorPaletteColors) {
  const lines = COLOR_PALETTE_VAR_NAMES.map(
    (name) => `  --color-${name}: ${colors[name]};`
  );

  return `${selector} {\n${lines.join("\n")}\n}`;
}

function colorPaletteToCss(palette: ColorPalette) {
  return `${cssBlock("@theme", palette.light)}\n\n${cssBlock(".dark", palette.dark)}\n`;
}

function ColorThemeExportDialog() {
  const { theme } = useColorTheme();

  const css = useMemo(() => colorPaletteToCss(theme), [theme]);

  return (
    <Dialog handle={exportDialogHandle}>
      <DialogPopup className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Export {theme.name} palette</DialogTitle>
          <DialogDescription>
            Paste into your global CSS. Charts read{" "}
            <code className="font-mono text-foreground">--chart-1</code> …{" "}
            <code className="font-mono text-foreground">--chart-5</code> for
            series and{" "}
            <code className="font-mono text-foreground">--chart-positive</code>{" "}
            /{" "}
            <code className="font-mono text-foreground">--chart-negative</code>{" "}
            for up / down values.
          </DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <DynamicCodeBlock
            code={css}
            codeblock={{
              className: "rounded-lg border",
              "data-line-numbers": true,
            }}
            lang="css"
          />
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}

export function ColorThemeSelector() {
  const {
    customTheme,
    editMode,
    previewColor,
    resetCustomTheme,
    setColor,
    theme,
    themeId,
    setThemeId,
  } = useColorTheme();

  const [view, setView] = useState<ViewMode>("list");
  const [direction, setDirection] = useState(1);

  const reduce = useReducedMotion();
  const custom = { direction, reduce };

  const options = customTheme
    ? [...COLOR_PALETTES, customTheme]
    : COLOR_PALETTES;

  const showList = useCallback(() => {
    setDirection(-1);
    setView("list");
  }, []);

  const showCustomize = useCallback(() => {
    setDirection(1);
    setView("customize");
  }, []);

  const colors = stripColors(theme, editMode);

  return (
    <>
      <Popover>
        <PopoverTrigger
          render={
            <Button variant="ghost">
              <span aria-hidden className="inline-flex shrink-0 items-center">
                {colors.slice(0, 3).map((color, index) => {
                  const backgroundColorStyle: React.CSSProperties &
                    Record<`--${string}`, string | number> = {
                    "--background-color": color,
                    "--z-index": colors.length - index,
                  };

                  return (
                    <span
                      className={cn(
                        "relative z-(--z-index) size-2.5 rounded-full bg-(--background-color)",
                        index > 0 &&
                          "-ms-1.5 [mask-image:radial-gradient(circle_at_1px_50%,transparent_6.75px,black_7.25px)]"
                      )}
                      key={color}
                      style={backgroundColorStyle}
                    />
                  );
                })}
              </span>
            </Button>
          }
        />
        <PopoverPopup className="w-64">
          <AnimatedSizeContainer
            height
            transition={
              reduce === true
                ? { duration: 0 }
                : { duration: 0.2, ease: "easeOut" }
            }
          >
            <AnimatePresence custom={custom} initial={false} mode="popLayout">
              <motion.div
                animate="center"
                custom={custom}
                exit="exit"
                initial="enter"
                key={view}
                variants={viewVariants}
              >
                {view === "list" ? (
                  <div className="flex flex-col gap-2">
                    <fieldset className="flex flex-col gap-0.5">
                      <legend className="px-2 pt-1 pb-1 text-2xs font-medium tracking-wide text-foreground-muted uppercase">
                        Chart palette
                      </legend>

                      {options.map((palette) => (
                        <PaletteOption
                          key={palette.id}
                          mode={editMode}
                          onSelect={setThemeId}
                          palette={palette}
                          selected={palette.id === themeId}
                        />
                      ))}
                    </fieldset>

                    <div className="grid grid-cols-2 gap-1 border-t pt-2">
                      <Button onClick={showCustomize} size="xs" variant="ghost">
                        <Icon icon={DashboardSquareEditIcon} />
                        <span>Edit</span>
                      </Button>

                      <DialogTrigger
                        handle={exportDialogHandle}
                        render={
                          <Button size="xs" variant="ghost">
                            <Icon icon={SourceCodeSquareIcon} />
                            <span>Export</span>
                          </Button>
                        }
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 px-1">
                    <div className="flex items-center gap-1">
                      <Button
                        aria-label="Back to palettes"
                        onClick={showList}
                        size="icon-xs"
                        variant="ghost"
                      >
                        <Icon icon={ChevronLeftIcon} />
                      </Button>

                      <p className="flex-1 text-xs font-medium text-foreground">
                        {theme.id === CUSTOM_COLOR_PALETTE_ID
                          ? "Custom palette"
                          : `Customize ${theme.name}`}
                      </p>

                      {customTheme ? (
                        <Button
                          aria-label="Reset custom palette"
                          onClick={resetCustomTheme}
                          size="icon-xs"
                          variant="ghost"
                        >
                          <Icon icon={Refresh01Icon} />
                        </Button>
                      ) : null}
                    </div>

                    <p className="text-2xs leading-snug text-pretty text-foreground-muted">
                      Editing {editMode} mode colors. Switch the site theme to
                      edit the {editMode === "dark" ? "light" : "dark"} mode
                      values.
                    </p>

                    <ColorPaletteEditor
                      colors={theme[editMode]}
                      onChange={setColor}
                      onPreview={previewColor}
                    />

                    <DialogTrigger
                      handle={exportDialogHandle}
                      render={
                        <Button size="xs" variant="secondary">
                          <Icon icon={SourceCodeSquareIcon} />
                          Export CSS
                        </Button>
                      }
                    />
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </AnimatedSizeContainer>
        </PopoverPopup>
      </Popover>

      <ColorThemeExportDialog />
    </>
  );
}

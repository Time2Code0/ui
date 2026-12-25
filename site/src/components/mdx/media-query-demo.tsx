"use client";

import { useMediaQuery } from "@/registry/hooks/use-media-query";
import { Badge } from "@/registry/ui/badge";

function Section({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; description?: string; value: boolean }[];
}) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-medium">{title}</h3>
      <ul className="divide-y rounded-xl border">
        {rows.map((row) => (
          <li
            className="flex items-center justify-between gap-2 px-3 py-2.5"
            key={row.label}
          >
            <div className="min-w-0">
              <code className="relative rounded-md bg-background-muted px-1.25 py-0.75 font-mono text-2sm break-all text-foreground-muted outline-none dark:text-foreground/75">
                {row.label}
              </code>
            </div>
            <div className="flex items-center gap-2">
              {row.description !== undefined && row.description !== "" ? (
                <span className="ms-2 text-xs text-foreground-muted">
                  {row.description}
                </span>
              ) : null}
              <Badge
                className="h-5.5 min-w-11 sm:h-6"
                radius="full"
                size="sm"
                variant={row.value ? "success" : "secondary"}
              >
                {row.value ? (
                  "true"
                ) : (
                  <span className="text-foreground-muted">false</span>
                )}
              </Badge>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MediaQueryDemo() {
  const sm = useMediaQuery("sm");
  const md = useMediaQuery("md");
  const lg = useMediaQuery("lg");
  const xl = useMediaQuery("xl");
  const xxl = useMediaQuery("2xl");

  const maxSm = useMediaQuery("max-sm");
  const maxMd = useMediaQuery("max-md");
  const maxLg = useMediaQuery("max-lg");

  const smToMd = useMediaQuery("sm:max-md");
  const mdToLg = useMediaQuery("md:max-lg");
  const lgToXl = useMediaQuery("lg:max-xl");

  const pointerCoarse = useMediaQuery({ pointer: "coarse" });
  const pointerFine = useMediaQuery({ pointer: "fine" });
  const darkMode = useMediaQuery("(prefers-color-scheme: dark)");
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  return (
    <div className="my-8 flex flex-col gap-6">
      <Section
        rows={[
          { description: "≥ 640px", label: `useMediaQuery("sm")`, value: sm },
          { description: "≥ 800px", label: `useMediaQuery("md")`, value: md },
          { description: "≥ 1024px", label: `useMediaQuery("lg")`, value: lg },
          { description: "≥ 1280px", label: `useMediaQuery("xl")`, value: xl },
          {
            description: "≥ 1536px",
            label: `useMediaQuery("2xl")`,
            value: xxl,
          },
        ]}
        title="Min-width (breakpoint and above)"
      />
      <Section
        rows={[
          {
            description: "< 640px",
            label: `useMediaQuery("max-sm")`,
            value: maxSm,
          },
          {
            description: "< 800px",
            label: `useMediaQuery("max-md")`,
            value: maxMd,
          },
          {
            description: "< 1024px",
            label: `useMediaQuery("max-lg")`,
            value: maxLg,
          },
        ]}
        title="Max-width (below breakpoint)"
      />
      <Section
        rows={[
          {
            description: "640 - 799px",
            label: `useMediaQuery("sm:max-md")`,
            value: smToMd,
          },
          {
            description: "800 - 1023px",
            label: `useMediaQuery("md:max-lg")`,
            value: mdToLg,
          },
          {
            description: "1024 - 1279px",
            label: `useMediaQuery("lg:max-xl")`,
            value: lgToXl,
          },
        ]}
        title="Ranges"
      />
      <Section
        rows={[
          {
            description: "touch",
            label: `useMediaQuery({ pointer: "coarse" })`,
            value: pointerCoarse,
          },
          {
            description: "mouse",
            label: `useMediaQuery({ pointer: "fine" })`,
            value: pointerFine,
          },
          {
            label: `useMediaQuery("(prefers-color-scheme: dark)")`,
            value: darkMode,
          },
          {
            label: `useMediaQuery("(prefers-reduced-motion: reduce)")`,
            value: reducedMotion,
          },
        ]}
        title="Device & preferences"
      />
    </div>
  );
}

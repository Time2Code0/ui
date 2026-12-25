import NextLink from "next/link";

export type LinkProps = React.ComponentProps<typeof NextLink>;

const isUrlObject = (
  href: LinkProps["href"]
): href is Exclude<LinkProps["href"], string> => typeof href !== "string";

export function Link({ href: url, ...props }: LinkProps) {
  const href = isUrlObject(url) ? (url.pathname ?? "") : url;

  const isExternal = href.startsWith("http");
  const isProtocal = href.startsWith("mailto:") || href.startsWith("tel:");

  return (
    <NextLink
      href={href}
      {...((isProtocal || isExternal) && {
        rel: "noopener noreferrer",
        target: "_blank",
      })}
      {...props}
    />
  );
}

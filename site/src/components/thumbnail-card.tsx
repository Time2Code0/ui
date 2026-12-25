import { CardOutline } from "@/components/card-outline";
import { getComponentThumbnail } from "@/components/thumbnails";
import { source } from "@/lib/source";
import { Card, CardFrame, CardFrameFooter } from "@/registry/ui/card";
import { Link } from "@/registry/ui/link";

export function ThumbnailCard({ slug }: { slug: string[] }) {
  const page = source.getPage(slug);

  if (!page) {
    return null;
  }

  return (
    // oxlint-disable-next-line outtrue/layout-only-classname, shadcn/no-restyle -- the link covers the whole card, so the card shows its focus
    <CardFrame className="group/card w-full min-w-0 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-foreground has-[a:focus-visible]:ring-offset-2 has-[a:focus-visible]:ring-offset-background">
      <Card className="pointer-events-none h-60 flex-none overflow-hidden">
        <div className="flex flex-1 bg-thumbnail">
          <div
            aria-hidden="true"
            className="flex flex-1 items-center justify-center p-6 transition-transform duration-200 ease-out motion-safe:translate-y-0.5 motion-safe:group-hover/card:translate-y-0"
            inert
          >
            {getComponentThumbnail(page.slugs.at(-1) ?? "")}
          </div>
        </div>
      </Card>

      <CardFrameFooter className="z-10 flex flex-col gap-0.5 px-4 py-3">
        <h2 className="text-md font-medium">
          <Link
            className="outline-none before:absolute before:inset-0 before:rounded-2xl"
            href={page.url}
          >
            {page.data.title}
          </Link>
        </h2>
        <p className="line-clamp-2 text-sm text-pretty text-foreground-muted">
          {page.data.description}
        </p>
      </CardFrameFooter>
      <CardOutline />
    </CardFrame>
  );
}

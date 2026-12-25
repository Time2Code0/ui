import { useEffect, useLayoutEffect, useState } from "react";

interface IndicatorRect {
  height: number;
  left: number;
  top: number;
  width: number;
}

function sameRect(a: IndicatorRect, b: IndicatorRect) {
  return (
    a.top === b.top &&
    a.left === b.left &&
    a.width === b.width &&
    a.height === b.height
  );
}

/**
 * Where the link to `href` sits inside `container`, for a highlight that slides between links
 * (kept in step with resizes: links can wrap, and content above them can unfold). `animate` turns
 * on after the first placement, so the highlight appears in place and only slides when the active
 * link changes.
 */
export function useActiveIndicator(
  container: React.RefObject<HTMLElement | null>,
  href: string | null
) {
  const [rect, setRect] = useState<IndicatorRect | null>(null);
  const [animate, setAnimate] = useState(false);
  const isPlaced = rect !== null;

  useLayoutEffect(() => {
    const root = container.current;
    const hasHref = href !== null && href !== "";

    const measure = () => {
      const link = hasHref
        ? root?.querySelector<HTMLElement>(`a[href="${CSS.escape(href)}"]`)
        : null;

      if (!(root && link) || link.getClientRects().length === 0) {
        setRect(null);

        return;
      }

      const outer = root.getBoundingClientRect();
      const inner = link.getBoundingClientRect();

      const next = {
        height: inner.height,
        left: inner.left - outer.left,
        top: inner.top - outer.top,
        width: inner.width,
      };

      setRect((current) =>
        current && sameRect(current, next) ? current : next
      );
    };

    measure();

    const observer = new ResizeObserver(measure);

    if (root) {
      observer.observe(root);
    }

    for (const child of root?.children ?? []) {
      if (child.getAttribute("aria-hidden") !== "true") {
        observer.observe(child);
      }
    }

    return () => {
      observer.disconnect();
    };
  }, [container, href]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setAnimate(isPlaced);
    });

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [isPlaced]);

  return { animate: animate && isPlaced, rect };
}

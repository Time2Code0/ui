"use client";

import { useEffect, useState } from "react";

export function useResizeObserver(
  elementRef: React.RefObject<Element | null> | null
) {
  const [entry, setEntry] = useState<ResizeObserverEntry>();

  useEffect(() => {
    const node = elementRef?.current;

    const observer = new ResizeObserver(
      ([resizeObserverEntry]: ResizeObserverEntry[]) => {
        setEntry(resizeObserverEntry);
      }
    );

    if (node) {
      observer.observe(node);
    }

    return () => {
      observer.disconnect();
    };
  }, [elementRef]);

  return entry;
}

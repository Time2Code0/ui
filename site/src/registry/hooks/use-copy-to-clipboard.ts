"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * @param delay - Timeout delay in milliseconds
 */
export function useCopyToClipboard(delay = 1500) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(
    () => () => {
      clearTimeout(timeoutRef.current);
    },
    []
  );

  const copyToClipboard = useCallback(
    async (text: string) => {
      try {
        await navigator.clipboard.writeText(text);

        setCopied(true);
        setError(null);
        clearTimeout(timeoutRef.current);

        timeoutRef.current = setTimeout(() => {
          setCopied(false);
        }, delay);
      } catch (error_) {
        console.error(error_);
        setError(
          error_ instanceof Error ? error_ : new Error("Failed to copy!")
        );
      }
    },
    [delay]
  );

  return { copied, copyToClipboard, error };
}

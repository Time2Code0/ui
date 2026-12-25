"use client";

import type { UseInViewOptions } from "motion/react";

import { useRef } from "react";

import { useInView } from "motion/react";

interface Props {
  children: ({
    ref,
    isInView,
  }: {
    ref: React.RefObject<HTMLDivElement | null>;
    isInView: boolean;
  }) => React.ReactNode;
  options?: UseInViewOptions;
}

const REVEAL_ONCE: UseInViewOptions = { once: true };

export function ScrollReveal({ children, options = REVEAL_ONCE }: Props) {
  const ref = useRef<React.ComponentRef<"div">>(null);
  const isInView = useInView(ref, options);

  return <>{children({ isInView, ref })}</>;
}

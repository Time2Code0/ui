"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "cn";
import { AnimatePresence, motion } from "motion/react";

import { useControllableState } from "@/registry/hooks/use-controllable-state";
import { useEventListener } from "@/registry/hooks/use-event-listener";
import { Portal } from "@/registry/ui/portal";

interface ImageZoomProps extends React.ComponentPropsWithRef<"button"> {
  gutter?: number;
  onOpenChange?: (open: boolean) => void;
}

export function ImageZoom({
  children,
  gutter = 24,
  className,
  onOpenChange,
  ...props
}: ImageZoomProps) {
  const imgRef = useRef<HTMLButtonElement>(null);

  const [animatingClose, setAnimatingClose] = useState(false);

  const [open, setOpen] = useControllableState({
    defaultProp: false,
    onChange: (nextOpen) => {
      onOpenChange?.(nextOpen);

      if (!nextOpen) {
        setAnimatingClose(true);
        setTimeout(() => {
          setAnimatingClose(false);
        }, 300);
      }
    },
  });

  const [rect, setRect] = useState({
    height: 0,
    left: 0,
    top: 0,
    transform: "scale(1)",
    width: 0,
  });

  const computeTransform = useCallback(() => {
    if (!imgRef.current) {
      return;
    }

    const elementRect = imgRef.current.getBoundingClientRect();
    const viewport = { height: window.innerHeight, width: window.innerWidth };

    const scale = Math.min(
      (viewport.width - 2 * gutter) / elementRect.width,
      (viewport.height - 2 * gutter) / elementRect.height
    );

    const viewportCenterX = viewport.width / 2;
    const viewportCenterY = viewport.height / 2;
    const itemCenterX = elementRect.left + elementRect.width / 2;
    const itemCenterY = elementRect.top + elementRect.height / 2;

    const translateX = (viewportCenterX - itemCenterX) / scale;
    const translateY = (viewportCenterY - itemCenterY) / scale;

    setRect({
      height: elementRect.height,
      left: elementRect.left,
      top: elementRect.top,
      transform: `scale(${scale}) translate(${translateX}px, ${translateY}px)`,
      width: elementRect.width,
    });
  }, [gutter]);

  useEffect(() => {
    if (open) {
      computeTransform();
      window.addEventListener("resize", computeTransform, { passive: true });
    }

    return () => {
      window.removeEventListener("resize", computeTransform);
    };
  }, [open, computeTransform]);

  useEffect(() => {
    if (animatingClose) {
      window.addEventListener("scroll", computeTransform, { passive: true });
    }

    return () => {
      window.removeEventListener("scroll", computeTransform);
    };
  }, [animatingClose, computeTransform]);

  useEventListener(
    "scroll",
    () => {
      if (open) {
        setOpen(false);
      }
    },
    undefined,
    { passive: true }
  );

  useEventListener("keydown", (e: KeyboardEvent) => {
    if (e.key === "Escape" || e.key === "ArrowDown" || e.key === "ArrowUp") {
      setOpen(false);
    }
  });

  return (
    <>
      {/* oxlint-disable-next-line outtrue/no-rebuilt-primitives -- the trigger wraps arbitrary media, not a styled Button */}
      <button
        className={cn(
          "relative block w-full cursor-zoom-in text-start",
          className
        )}
        data-hidden={animatingClose || open}
        onClick={(e) => {
          // WARNING: portal clicks bubble through the React tree; without this guard a close click reopens the zoom.
          if (open || animatingClose) {
            return;
          }

          e.stopPropagation();
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (open || animatingClose) {
            return;
          }

          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.stopPropagation();
            setOpen(true);
          }
        }}
        ref={imgRef}
        type="button"
        {...props}
      >
        {children}
      </button>

      <AnimatePresence custom={rect}>
        {open ? (
          <Portal>
            <motion.div
              animate={{ opacity: 1 }}
              className="pointer-events-none fixed inset-0 z-50 bg-background/80"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
            />

            {/* oxlint-disable-next-line outtrue/no-rebuilt-primitives -- full-screen click target that closes the zoom */}
            <button
              // oxlint-disable-next-line outtrue/no-rebuilt-primitives -- the zoomed media is measured and moved by motion, which Dialog cannot do
              className="fixed inset-0 z-50 cursor-zoom-out"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setOpen(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
                  e.preventDefault();
                  e.stopPropagation();
                  setOpen(false);
                }
              }}
              type="button"
            >
              <motion.div
                animate="visible"
                className="absolute"
                exit="invisible"
                initial="invisible"
                transition={{ bounce: 0, duration: 0.4, type: "spring" }}
                variants={{
                  invisible: (custom: typeof rect | null) => ({
                    ...(custom ?? rect),
                    transform: "scale(1) translate(0px, 0px)",
                    transition: {
                      top: {
                        duration: 0,
                      },
                    },
                  }),
                  visible: () => ({ ...rect }),
                }}
              >
                {children}
              </motion.div>
            </button>
          </Portal>
        ) : null}
      </AnimatePresence>
    </>
  );
}

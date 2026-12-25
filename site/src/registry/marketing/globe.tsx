"use client";

import type { COBEOptions } from "cobe";

import { useEffect, useRef } from "react";

import { useSpring } from "@react-spring/web";
import { cn } from "cn";
import createGlobe from "cobe";
import { useInView } from "motion/react";

export const DEFAULT_COBE_OPTIONS: COBEOptions = {
  baseColor: [1, 1, 1],
  dark: 0,
  devicePixelRatio: 2,
  diffuse: 1.2,
  glowColor: [0.8, 0.8, 0.8],
  height: 800,
  mapBrightness: 4,
  mapSamples: 20_000,
  markerColor: [251 / 255, 100 / 255, 21 / 255],
  markers: [],
  // oxlint-disable-next-line eslint/no-empty-function -- cobe requires the callback, and Globe passes its own
  onRender: () => {},
  phi: 0,
  theta: 0.15,
  width: 800,
};

function GlobeAnimation({ config }: { config: COBEOptions }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerInteracting = useRef<number | null>(null);
  const pointerInteractionMovement = useRef(0);

  const [{ r }, api] = useSpring(() => ({
    config: {
      friction: 40,
      mass: 1,
      precision: 0.001,
      tension: 280,
    },
    r: 0,
  }));

  const updatePointerInteraction = (value: number | null) => {
    pointerInteracting.current = value;

    if (canvasRef.current !== null) {
      canvasRef.current.style.cursor =
        value !== null && value !== 0 ? "grabbing" : "grab";
    }
  };

  const updateMovement = (clientX: number) => {
    if (pointerInteracting.current !== null) {
      const delta = clientX - pointerInteracting.current;
      pointerInteractionMovement.current = delta;
      void Promise.all(api.start({ r: delta / 200 }));
    }
  };

  useEffect(() => {
    let phi = 0;
    let width = 0;

    const onResize = () => {
      if (canvasRef.current) {
        width = canvasRef.current.offsetWidth;
      }
    };

    window.addEventListener("resize", onResize);
    onResize();

    const canvas = canvasRef.current;

    const globe = canvas
      ? createGlobe(canvas, {
          ...config,
          height: width * 2,
          onRender: (state) => {
            phi += 0.002;
            Object.assign(state, {
              height: width * 2,
              phi: phi + r.get(),
              width: width * 2,
            });
          },
          width: width * 2,
        })
      : null;

    const timer = setTimeout(() => {
      if (canvas) {
        canvas.style.opacity = "1";
      }
    }, 0);

    return () => {
      globe?.destroy();
      clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, [config, r]);

  return (
    <canvas
      className={cn(
        "size-full opacity-0 transition-opacity duration-1000 [contain:layout_paint_size]"
      )}
      onMouseMove={(e) => {
        updateMovement(e.clientX);
      }}
      onPointerDown={(e) => {
        updatePointerInteraction(
          e.clientX - pointerInteractionMovement.current
        );
      }}
      onPointerOut={() => {
        updatePointerInteraction(null);
      }}
      onPointerUp={() => {
        updatePointerInteraction(null);
      }}
      onTouchMove={(e) => {
        if (e.touches[0]) {
          updateMovement(e.touches[0].clientX);
        }
      }}
      ref={canvasRef}
    />
  );
}

let webglSupport: boolean | undefined;

function supportsWebGL() {
  webglSupport ??=
    document.createElement("canvas").getContext("webgl") !== null;

  return webglSupport;
}

export function Globe({
  config = DEFAULT_COBE_OPTIONS,
  className,
}: {
  config?: COBEOptions;
  className?: string;
}) {
  const ref = useRef(null);
  const isInView = useInView(ref);

  const isHidden = isInView && !supportsWebGL();

  return (
    <div
      className={cn(
        isHidden
          ? "hidden"
          : "absolute inset-0 mx-auto aspect-square w-full max-w-150",
        className
      )}
      ref={ref}
    >
      {isInView && !isHidden ? <GlobeAnimation config={config} /> : null}
    </div>
  );
}

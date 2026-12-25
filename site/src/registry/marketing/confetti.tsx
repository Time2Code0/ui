"use client";

import type {
  CreateTypes as ConfettiInstance,
  Options as ConfettiOptions,
  GlobalOptions as GlobalConfettiOptions,
} from "canvas-confetti";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from "react";

import confetti, { create as createConfetti } from "canvas-confetti";

interface ConfettiApi {
  fire: (options?: ConfettiOptions) => void;
}

const ConfettiContext = createContext<ConfettiApi | undefined>(undefined);

const DEFAULT_GLOBAL_OPTIONS: GlobalConfettiOptions = { resize: true };

function Confetti({
  ref,
  children,
  manualStart = false,
  options,
  globalOptions = DEFAULT_GLOBAL_OPTIONS,
  ...props
}: Omit<React.ComponentPropsWithRef<"canvas">, "ref"> & {
  ref: React.Ref<ConfettiApi> | undefined;
  manualStart?: boolean;
  options?: ConfettiOptions;
  globalOptions?: GlobalConfettiOptions;
}) {
  const instanceRef = useRef<ConfettiInstance | null>(null);

  const canvasRef = useCallback(
    (node: HTMLCanvasElement | null) => {
      if (node === null) {
        instanceRef.current?.reset();
        instanceRef.current = null;
      } else {
        if (instanceRef.current) {
          return;
        }

        instanceRef.current = createConfetti(node, globalOptions);
      }
    },
    [globalOptions]
  );

  const fire = useCallback(
    (opts: ConfettiOptions = {}) => {
      void instanceRef.current?.({ ...options, ...opts });
    },
    [options]
  );

  const api = useMemo(
    () => ({
      fire,
    }),
    [fire]
  );

  useImperativeHandle(ref, () => api, [api]);

  useEffect(() => {
    if (!manualStart) {
      fire();
    }
  }, [manualStart, fire]);

  return (
    <ConfettiContext.Provider value={api}>
      <canvas ref={canvasRef} {...props} />
      {children}
    </ConfettiContext.Provider>
  );
}

const useConfetti = () => {
  const context = use(ConfettiContext);

  if (!context) {
    throw new Error("useConfetti must be used within <Confetti />");
  }

  return context;
};

const shapeFromText = (options: {
  text: string;
  scalar?: number;
  color?: string;
  fontFamily?: string;
}) => confetti.shapeFromText({ ...options });

const shapeFromPath = (options: { path: string; matrix?: DOMMatrix }) =>
  confetti.shapeFromPath({ ...options });

export type { ConfettiApi };

export { Confetti, shapeFromPath, shapeFromText, useConfetti };

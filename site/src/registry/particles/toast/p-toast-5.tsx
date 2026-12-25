"use client";

import { Button } from "@/registry/ui/button";
import { toastManager } from "@/registry/ui/toast";

export function Particle() {
  return (
    <Button
      onClick={() => {
        const { promise, reject, resolve } = Promise.withResolvers<string>();

        setTimeout(() => {
          if (Math.random() > 0.3) {
            resolve("Data loaded successfully");
          } else {
            reject(new Error("Failed to load data"));
          }
        }, 2000);

        void toastManager.promise(promise, {
          error: () => ({
            description: "Please try again.",
            title: "Something went wrong",
          }),
          loading: {
            description: "The promise is loading.",
            title: "Loading…",
          },
          success: (data: string) => ({
            description: `Success: ${data}`,
            title: "This is a success toast!",
          }),
        });
      }}
      variant="outline"
    >
      Run Promise
    </Button>
  );
}

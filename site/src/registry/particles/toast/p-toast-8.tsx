"use client";

import { useRef, useState } from "react";

import { Button } from "@/registry/ui/button";
import { Spinner } from "@/registry/ui/loading";
import { anchoredToastManager } from "@/registry/ui/toast";

export function Particle() {
  const submitRef = useRef<HTMLButtonElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const toastIdRef = useRef<string | null>(null);

  function handleSubmit() {
    if (!submitRef.current || isSubmitting) {
      return;
    }

    if (toastIdRef.current !== null && toastIdRef.current !== "") {
      anchoredToastManager.close(toastIdRef.current);
      toastIdRef.current = null;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      toastIdRef.current = anchoredToastManager.add({
        description: "The server is not responding. Please try again later.",
        positionerProps: {
          anchor: submitRef.current,
          sideOffset: 4,
        },
        title: "Error submitting form",
        type: "error",
      });
    }, 2000);
  }

  return (
    <Button
      disabled={isSubmitting}
      onClick={handleSubmit}
      ref={submitRef}
      variant="outline"
    >
      {isSubmitting ? (
        <>
          <Spinner />
          Submitting…
        </>
      ) : (
        "Submit"
      )}
    </Button>
  );
}

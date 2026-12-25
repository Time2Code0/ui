"use client";

import { useState } from "react";

import { Card, CardPanel } from "@/registry/ui/card";
import { ColorPicker } from "@/registry/ui/color-picker";
import { Field, FieldDescription, FieldLabel } from "@/registry/ui/field";

export function Particle() {
  const [overlay, setOverlay] = useState<string | null>("rgb(15 23 42 / 0.55)");

  const overlayStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--overlay": overlay ?? "transparent",
  };

  return (
    <Card className="w-full max-w-sm overflow-hidden">
      <div className="relative flex h-40 items-end bg-[linear-gradient(135deg,#f97316,#ec4899_45%,#6366f1)] p-5">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-(--overlay)"
          style={overlayStyle}
        />
        <div className="relative">
          <p className="text-xs font-medium tracking-wide text-white/80 uppercase">
            New season
          </p>
          <p className="text-lg font-semibold text-white">Spring collection</p>
        </div>
      </div>
      <CardPanel>
        <Field>
          <FieldLabel htmlFor="banner-overlay" id="banner-overlay-label">
            Banner overlay
          </FieldLabel>
          <ColorPicker
            alpha
            aria-describedby="banner-overlay-description"
            aria-labelledby="banner-overlay-label"
            format="rgb"
            id="banner-overlay"
            onValueChange={setOverlay}
            value={overlay}
          />
          <FieldDescription id="banner-overlay-description">
            Darken the artwork so the headline stays readable.
          </FieldDescription>
        </Field>
      </CardPanel>
    </Card>
  );
}

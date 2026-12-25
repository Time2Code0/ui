"use client";

import { useEffect, useRef } from "react";

import {
  ComputerIcon,
  Database01Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import { useTransform } from "motion/react";

import { useClock } from "@/registry/hooks/use-clock";
import { Beam as BorderBeam } from "@/registry/marketing/animated-border";
import { ArcText } from "@/registry/marketing/arc-text";
import { Beam } from "@/registry/marketing/beam";
import { Counter } from "@/registry/marketing/counter";
import { GradientText } from "@/registry/marketing/gradient-text";
import { ImageComparison } from "@/registry/marketing/image-comparison";
import { MagicButton } from "@/registry/marketing/magic-button";
import { MagicText } from "@/registry/marketing/magic-text";
import { Marquee } from "@/registry/marketing/marquee";
import { Noise } from "@/registry/marketing/noise";
import { Orbit, Satellite } from "@/registry/marketing/orbit";
import { OutlinedText } from "@/registry/marketing/outlined-text";
import { Square } from "@/registry/marketing/pattern";
import { Pill } from "@/registry/marketing/pill";
import { PixelatedText } from "@/registry/marketing/pixelated-text";
import { RetroGrid } from "@/registry/marketing/retro-grid";
import { RotateInterval } from "@/registry/marketing/rotate-interval";
import { ShinyText } from "@/registry/marketing/shiny-text";
import { TextMarker } from "@/registry/marketing/text-marker";
import { Ticker } from "@/registry/marketing/ticker";
import { Typewriter } from "@/registry/marketing/typewriter";
import { Icon } from "@/registry/ui/icon";

interface DemoProps {
  /** False while the cell is out of view or the visitor prefers reduced motion. */
  isPlaying: boolean;
}

const headline = "font-semibold text-3xl tracking-tight";

/** A clock that stands still while the demo is paused. */
function usePausableClock(isPlaying: boolean) {
  const clock = useClock();
  const { setRate } = clock;

  useEffect(() => {
    setRate(isPlaying ? 1 : 0);
  }, [isPlaying, setRate]);

  return clock;
}

function AnimatedBorderDemo() {
  return (
    <BorderBeam
      className="-inset-px"
      containerClassName="w-full max-w-64 rounded-xl border bg-background p-4 text-center font-medium text-sm"
      size={90}
    >
      Now in beta
    </BorderBeam>
  );
}

function BeamNode({
  icon,
  ref,
}: {
  icon: React.ComponentProps<typeof Icon>["icon"];
  ref: React.Ref<HTMLDivElement>;
}) {
  return (
    <div
      className="z-10 flex size-10 items-center justify-center rounded-full border bg-background shadow-sm"
      ref={ref}
    >
      <Icon className="size-4.5" icon={icon} />
    </div>
  );
}

function CounterDemo({ isPlaying }: DemoProps) {
  const className = "font-semibold text-2xl tabular-nums";

  return isPlaying ? (
    <Counter className={className} to={2500} />
  ) : (
    <span className={className}>2,500</span>
  );
}

function BeamDemo({ isPlaying }: DemoProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const clientRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<HTMLDivElement>(null);
  const databaseRef = useRef<HTMLDivElement>(null);

  return (
    // Beam measures in screen pixels, so it can't sit in a magnified mosaic.
    <div
      className="relative flex w-full max-w-72 items-center justify-between [zoom:calc(1/var(--mosaic-zoom,1))]"
      ref={containerRef}
    >
      <BeamNode icon={ComputerIcon} ref={clientRef} />
      <BeamNode icon={SparklesIcon} ref={modelRef} />
      <BeamNode icon={Database01Icon} ref={databaseRef} />
      {isPlaying ? (
        <>
          <Beam
            containerRef={containerRef}
            duration={4}
            fromRef={clientRef}
            toRef={modelRef}
          />
          <Beam
            containerRef={containerRef}
            duration={4}
            fromRef={modelRef}
            toRef={databaseRef}
          />
        </>
      ) : (
        <div className="absolute inset-x-5 top-1/2 h-0.5 -translate-y-1/2 bg-foreground/10" />
      )}
    </div>
  );
}

const companies = ["Acme", "Globex", "Initech", "Umbrella", "Hooli", "Stark"];

function MarqueeDemo() {
  return (
    <div className="mask-x-from-85% absolute inset-0 flex items-center">
      <Marquee className="p-0" repeat={3}>
        {companies.map((company) => (
          <div
            className="rounded-xl border bg-background px-5 py-3 font-semibold text-sm"
            key={company}
          >
            {company}
          </div>
        ))}
      </Marquee>
    </div>
  );
}

function NoiseDemo() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-primary to-secondary">
      <Noise blendMode="overlay" grainSize={2} opacity={0.6} />
      <span className={`relative text-white ${headline}`}>Noise</span>
    </div>
  );
}

const ORBIT_MS = 12_000;

function OrbitDemo({ isPlaying }: DemoProps) {
  const clock = usePausableClock(isPlaying);
  const angle = useTransform(clock.value, (value) => (value / ORBIT_MS) * 360);
  const opposite = useTransform(angle, (value) => value + 180);

  return (
    <Orbit className="size-40 rounded-full border border-dashed">
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="size-10 rounded-full bg-linear-to-br from-primary to-secondary" />
      </div>
      <Satellite position={angle}>
        <span className="block size-4 rounded-full bg-primary" />
      </Satellite>
      <Satellite position={opposite}>
        <span className="block size-3 rounded-full bg-secondary" />
      </Satellite>
    </Orbit>
  );
}

function PatternDemo() {
  return (
    <Square
      height={28}
      squares={[
        [2, 1],
        [4, 3],
        [1, 5],
        [5, 6],
      ]}
      width={28}
    />
  );
}

function RetroGridDemo() {
  return (
    <>
      <RetroGrid gradient />
      <span className={`relative ${headline}`}>Retro Grid</span>
    </>
  );
}

const adverbs = ["faster", "better", "together"];

function RotateIntervalDemo({ isPlaying }: DemoProps) {
  return (
    <div className={`flex items-center gap-2 ${headline}`}>
      Build
      {isPlaying ? (
        <RotateInterval interval={2000} items={adverbs} />
      ) : (
        <span>{adverbs[0]}</span>
      )}
    </div>
  );
}

function TickerDemo({ isPlaying }: DemoProps) {
  const clock = usePausableClock(isPlaying);

  return (
    <Ticker
      className="h-10 w-full max-w-72 rounded-lg border"
      clock={clock}
      duration={8000}
    >
      <div className="flex size-full items-center justify-around font-medium text-sm">
        <span>Design</span>
        <span>·</span>
        <span>Develop</span>
        <span>·</span>
        <span>Deploy</span>
      </div>
    </Ticker>
  );
}

const products = ["websites", "dashboards", "stores"];

function TypewriterDemo({ isPlaying }: DemoProps) {
  return (
    <div className={headline}>
      Build{" "}
      {isPlaying ? (
        <Typewriter className="text-primary" text={products} />
      ) : (
        <span className="text-primary">{products[0]}</span>
      )}
    </div>
  );
}

const ARC_RADIUS = 80;

const arcText = "ArcText ✦ ".repeat(4);

const demos: Record<string, React.ComponentType<DemoProps>> = {
  "animated-border": AnimatedBorderDemo,
  "arc-text": () => (
    <ArcText
      charWidth={(2 * Math.PI * ARC_RADIUS) / arcText.length}
      className="relative"
      radius={ARC_RADIUS}
      text={arcText}
    />
  ),
  beam: BeamDemo,
  counter: CounterDemo,
  "gradient-text": () => (
    <GradientText animate className="font-semibold text-4xl tracking-tight">
      Gradient
    </GradientText>
  ),
  "image-comparison": () => (
    <ImageComparison
      after="/images/comparison-after.svg"
      before="/images/comparison-before.svg"
      className="absolute! inset-0"
    />
  ),
  "magic-button": () => (
    <div className="dark absolute inset-0 flex items-center justify-center bg-background text-foreground">
      <MagicButton>Get started</MagicButton>
    </div>
  ),
  "magic-text": () => (
    <p className={headline}>
      A bit of <MagicText>magic</MagicText>
    </p>
  ),
  marquee: MarqueeDemo,
  noise: NoiseDemo,
  orbit: OrbitDemo,
  "outlined-text": () => (
    <p className="font-bold text-6xl tracking-tight">
      <OutlinedText>Outlined</OutlinedText>
    </p>
  ),
  pattern: PatternDemo,
  pill: () => (
    <Pill animate className="text-sm">
      Now with animated borders
    </Pill>
  ),
  "pixelated-text": () => (
    <p className="font-black text-7xl tracking-tight">
      <PixelatedText>PIXEL</PixelatedText>
    </p>
  ),
  "retro-grid": RetroGridDemo,
  "rotate-interval": RotateIntervalDemo,
  "shiny-text": () => <ShinyText className="font-medium">Shiny text</ShinyText>,
  "text-marker": () => (
    <p className="font-semibold text-2xl tracking-tight">
      It is <TextMarker>easy to use</TextMarker>
    </p>
  ),
  ticker: TickerDemo,
  typewriter: TypewriterDemo,
};

export function MarketingDemo({
  isPlaying,
  slug,
}: DemoProps & { slug: string }) {
  const Demo = demos[slug];

  return Demo ? <Demo isPlaying={isPlaying} /> : null;
}

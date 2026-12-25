import { cn } from "cn";

interface Props {
  angle?: number;
  className?: string;
  colors?: string[];
  duration?: number;
  height?: number;
}

const DEFAULT_COLORS = ["#006354", "#006efe", "#9440d5", "#f12b82", "#ffae00"];

export function NorthernLights({
  angle = 110,
  height = 512,
  colors = DEFAULT_COLORS,
  duration = 25,
  className,
}: Props) {
  const lightsStyle: React.CSSProperties &
    Record<`--${string}`, string | number> = {
    "--angle": `${angle}deg`,
    "--duration": `${duration}s`,
    "--gaps":
      "repeating-linear-gradient(var(--angle), var(--color-background) 0%, var(--color-background) 7%, transparent 10%, transparent 12%, var(--color-background) 19%)",
    "--height": `${height}px`,
    "--lights": `repeating-linear-gradient(var(--angle), ${colors.map((color, index) => `${color} ${(index + 1) * 5 + 5}%`).join(", ")})`,
  };

  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0", className)}
      style={lightsStyle}
    >
      <div className="absolute top-0 left-1/2 h-(--height) w-full -translate-x-1/2">
        <div className="absolute inset-0 [mask-image:radial-gradient(farthest-corner_at_50%_18%,black_27%,transparent_70%)]">
          <div className="absolute inset-0 overflow-hidden">
            {/* oxlint-disable-next-line outtrue/no-raw-values, shadcn/no-arbitrary-values -- the light needs exactly this much blur */}
            <div className="pointer-events-none absolute -inset-2.5 transform-gpu animate-in overflow-hidden [background-image:var(--gaps),var(--lights)] [background-size:120%,200%] bg-center text-white blur-[46px] invert transition-opacity duration-500 fade-in-0 dark:text-black dark:opacity-70 dark:invert-0">
              <div className="absolute h-full w-[300%] animate-northern-lights [background-image:var(--gaps),var(--lights)] [background-size:100%_100%] bg-center mix-blend-difference" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { cn } from "cn";

function Spinner({ className, ...props }: React.ComponentProps<"output">) {
  return (
    <output
      aria-label="Loading"
      className={cn("flex size-4 items-center justify-center", className)}
      data-slot="spinner"
      {...props}
    >
      <svg
        aria-hidden="true"
        className="size-full animate-spinner"
        height="24"
        viewBox="0 0 24 24"
        width="24"
      >
        {Array.from({ length: 8 }, (_, i) => ({
          id: `spinner-bar-${i}`,
          opacity: +(1 - (i / 8) * 0.85).toFixed(2),
          rotation: i * 45,
        })).map(({ id, opacity, rotation }) => (
          <rect
            fill="currentColor"
            fillOpacity={opacity}
            height="5"
            key={id}
            rx="1"
            transform={`rotate(${rotation} 12 12)`}
            width="2"
            x="11"
            y="2.5"
          />
        ))}
      </svg>
    </output>
  );
}

function SpinnerCircle({
  className,
  ...props
}: React.ComponentProps<"output">) {
  return (
    <output
      aria-label="Loading"
      className={cn("flex size-4 items-center justify-center", className)}
      data-slot="spinner"
      {...props}
    >
      <svg
        aria-hidden="true"
        className="size-full animate-spin"
        fill="none"
        height="24"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        viewBox="0 0 24 24"
        width="24"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
      </svg>
    </output>
  );
}

function SpinnerCircleFilled({
  className,
  ...props
}: React.ComponentProps<"output">) {
  const r = 9;
  const c = +(2 * Math.PI * r).toFixed(2);

  return (
    <output
      aria-label="Loading"
      className={cn("flex size-4 items-center justify-center", className)}
      data-slot="spinner"
      {...props}
    >
      <svg
        aria-hidden="true"
        className="size-full"
        fill="none"
        height="24"
        viewBox="0 0 24 24"
        width="24"
      >
        <circle
          cx="12"
          cy="12"
          r={r}
          stroke="currentColor"
          strokeOpacity="0.2"
          strokeWidth="2.5"
        />
        <circle
          className="origin-center animate-spinner-circle transform-fill"
          cx="12"
          cy="12"
          r={r}
          stroke="currentColor"
          strokeDasharray={`${+(c * 0.25).toFixed(2)} ${+(c * 0.75).toFixed(2)}`}
          strokeLinecap="round"
          strokeWidth="2.5"
        />
      </svg>
    </output>
  );
}

function SpinnerEllipsis({
  className,
  ...props
}: React.ComponentProps<"output">) {
  return (
    <output
      aria-label="Loading"
      className={cn("flex items-center gap-1.5 text-foreground", className)}
      data-slot="spinner"
      {...props}
    >
      {[
        { delay: "delay-0", id: "spinner-ellipsis-dot-1" },
        { delay: "delay-200", id: "spinner-ellipsis-dot-2" },
        { delay: "delay-400", id: "spinner-ellipsis-dot-3" },
      ].map(({ delay, id }) => (
        <span
          className={cn(
            "size-2 animate-spinner-ellipsis rounded-full bg-current",
            delay
          )}
          key={id}
        />
      ))}
    </output>
  );
}

export { Spinner, SpinnerCircle, SpinnerCircleFilled, SpinnerEllipsis };

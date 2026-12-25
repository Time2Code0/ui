import { cn } from "cn";

interface Props extends Omit<
  React.ComponentPropsWithoutRef<"div">,
  "children"
> {
  delay?: number;
  splitBy?: "none" | "char" | "word";
  text: string;
}

function DisplayToken({
  token,
  splitBy,
}: {
  token: string;
  splitBy?: "none" | "char" | "word";
}) {
  if (splitBy === "word") {
    return (
      <>
        {token}
        <span>&nbsp;</span>
      </>
    );
  }

  if (splitBy === "char" && token === " ") {
    return <span>&nbsp;</span>;
  }

  return token;
}

export function HoverRotateText({
  text,
  delay = 20,
  splitBy = "char",
  className,
  ...props
}: Props) {
  let tokens = [text];

  if (splitBy === "char") {
    tokens = text.split("");
  } else if (splitBy === "word") {
    tokens = (text.match(/\S+|\s+/gu) ?? []).filter((entry) => entry !== " ");
  }

  return (
    <div className={cn("group relative overflow-hidden", className)} {...props}>
      <span className="flex">
        {tokens.map((token, index) => {
          const transitionDelayStyle: React.CSSProperties &
            Record<`--${string}`, string | number> = {
            "--transition-delay": `calc((${index} + 1) * ${delay}ms)`,
          };

          return (
            <span
              className="transition-transform delay-(--transition-delay) duration-500 ease-in-out group-hover:-translate-y-full hover:duration-300"
              key={`source-${index.toString()}`}
              style={transitionDelayStyle}
            >
              <DisplayToken splitBy={splitBy} token={token} />
            </span>
          );
        })}
      </span>

      <span className="absolute inset-s-0 top-0 flex">
        {tokens.map((token, index) => {
          const transitionDelayStyle2: React.CSSProperties &
            Record<`--${string}`, string | number> = {
            "--transition-delay": `calc((${index} + 1) * ${delay}ms)`,
          };

          return (
            <span
              className="flex translate-y-full transition-transform delay-(--transition-delay) duration-500 ease-in-out group-hover:translate-y-0 hover:duration-300"
              key={`copy-${index.toString()}`}
              style={transitionDelayStyle2}
            >
              <DisplayToken splitBy={splitBy} token={token} />
            </span>
          );
        })}
      </span>
    </div>
  );
}

import { cancel, isCancel } from "@clack/prompts";

import { CliError } from "./errors";

/** Prompts are skipped when `--yes` is passed or there is no terminal. */
export function isInteractive(yes = false) {
  return (
    !yes &&
    process.stdin.isTTY &&
    (process.env.CI === undefined || process.env.CI === "")
  );
}

function isAnswer<T>(value: T): value is Exclude<T, symbol> {
  return !isCancel(value);
}

/** Returns the answer of a clack prompt, exits when the user cancels. */
export function unwrap<T>(value: T) {
  if (!isAnswer(value)) {
    cancel("Cancelled.");
    process.exit(0);
  }

  return value;
}

export function requireInteractive(interactive: boolean, message: string) {
  if (!interactive) {
    throw new CliError(message);
  }
}

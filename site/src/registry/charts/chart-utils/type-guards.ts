export function isNumber(value: unknown): value is number {
  return typeof value === "number";
}

export function isString(value: unknown): value is string {
  return typeof value === "string";
}

export function isFunction(
  value: unknown
): value is (...args: never[]) => void {
  return typeof value === "function";
}

/** Any non-null object, arrays included. */
export function isObject(value: unknown): value is object {
  return typeof value === "object" && value !== null;
}

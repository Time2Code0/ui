"use client";

import {
  useCallback,
  useEffect,
  useInsertionEffect,
  useRef,
  useState,
} from "react";

interface UseControllableStateParams<T> {
  defaultProp: T;
  onChange?: ((state: T) => void) | undefined;
  prop?: T | undefined;
}

function isUpdater<T>(
  value: React.SetStateAction<T>
): value is (previousState: T) => T {
  return typeof value === "function";
}

function useUncontrolledState<T>({
  defaultProp,
  onChange,
}: Omit<UseControllableStateParams<T>, "prop">) {
  const [value, setValue] = useState(defaultProp);
  const prevValueRef = useRef(value);
  const onChangeRef = useRef(onChange);

  useInsertionEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (prevValueRef.current !== value) {
      onChangeRef.current?.(value);
      prevValueRef.current = value;
    }
  }, [value]);

  return [value, setValue, onChangeRef] as const;
}

/**
 * Hook for state that can be controlled by a prop or managed internally.
 * @template T - The type of the state.
 * @param {T} params.defaultProp - The initial value while uncontrolled.
 * @param {(state: T) => void} [params.onChange] - Called when the value changes, or should change while controlled.
 * @param {T} [params.prop] - The controlled value. The state is uncontrolled while this is `undefined`.
 */
export function useControllableState<T>({
  defaultProp,
  onChange,
  prop,
}: UseControllableStateParams<T>) {
  const [uncontrolledValue, setUncontrolledValue, onChangeRef] =
    useUncontrolledState({ defaultProp, onChange });

  const setValue = useCallback<React.Dispatch<React.SetStateAction<T>>>(
    (nextValue) => {
      if (prop === undefined) {
        setUncontrolledValue(nextValue);

        return;
      }

      const newValue = isUpdater(nextValue) ? nextValue(prop) : nextValue;

      if (newValue !== prop) {
        onChangeRef.current?.(newValue);
      }
    },
    [prop, setUncontrolledValue, onChangeRef]
  );

  const isControlled = prop !== undefined;

  return [isControlled ? prop : uncontrolledValue, setValue] as const;
}

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Falso mientras la página que llegó del servidor todavía no responde. */
export function useIsReady(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

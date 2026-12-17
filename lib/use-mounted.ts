import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False during the server render and hydration, true once running in the
 * browser. Use it to hold back markup that depends on client-only state
 * (like the resolved theme) so it never mismatches the server HTML.
 */
export function useMounted() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

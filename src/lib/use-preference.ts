"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import {
  applyPreferences,
  DEFAULT_PREFERENCES,
  type Preferences,
} from "@/lib/preferences";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function refresh() {
  applyPreferences();
  listeners.forEach((listener) => listener());
}

export function usePreference<Name extends keyof Preferences>(
  name: Name,
): Preferences[Name] {
  return useSyncExternalStore(
    subscribe,
    () =>
      (document.documentElement.dataset[name] as
        | Preferences[Name]
        | undefined) ?? DEFAULT_PREFERENCES[name],
    () => DEFAULT_PREFERENCES[name],
  );
}

export function savePreference<Name extends keyof Preferences>(
  name: Name,
  value: Preferences[Name],
) {
  try {
    localStorage.setItem(name, value);
  } catch {
    // Sin almacenamiento, dura hasta recargar la página.
  }
  document.documentElement.dataset[name] = value;
  listeners.forEach((listener) => listener());
}

/** Sigue los cambios del sistema y los que se hagan en otra pestaña. */
export function KeepPreferences() {
  useLayoutEffect(() => {
    // En desarrollo, React vuelve a montar la página y borra los atributos.
    refresh();
    const system = matchMedia("(prefers-color-scheme: dark)");
    system.addEventListener("change", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      system.removeEventListener("change", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return null;
}

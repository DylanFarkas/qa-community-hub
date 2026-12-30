import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { PREFERENCES_SCRIPT } from "@/lib/preferences";
import {
  KeepPreferences,
  savePreference,
  usePreference,
} from "@/lib/use-preference";

const { dataset } = document.documentElement;

function useSystemTheme(theme: "light" | "dark") {
  vi.stubGlobal("matchMedia", () => ({
    matches: theme === "dark",
    addEventListener() {},
    removeEventListener() {},
  }));
}

/** Como en la página: solo el texto, sin nada de este módulo a mano. */
function runScript() {
  new Function(PREFERENCES_SCRIPT)();
}

beforeEach(() => useSystemTheme("light"));

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  delete dataset.theme;
  delete dataset.sidebar;
});

test("sin nada guardado usa el tema del sistema y el menú abierto", () => {
  runScript();
  expect(dataset).toMatchObject({ theme: "light", sidebar: "expanded" });

  useSystemTheme("dark");
  runScript();
  expect(dataset.theme).toBe("dark");
});

test("lo guardado vale más que el sistema, y lo inválido se ignora", () => {
  localStorage.setItem("theme", "light");
  localStorage.setItem("sidebar", "collapsed");
  useSystemTheme("dark");
  runScript();
  expect(dataset).toMatchObject({ theme: "light", sidebar: "collapsed" });

  localStorage.setItem("theme", "<script>");
  localStorage.setItem("sidebar", "otro");
  runScript();
  expect(dataset).toMatchObject({ theme: "dark", sidebar: "expanded" });
});

test("sin acceso al almacenamiento no falla", () => {
  vi.stubGlobal("localStorage", {
    getItem() {
      throw new Error("bloqueado");
    },
    setItem() {
      throw new Error("bloqueado");
    },
    clear() {},
  });
  runScript();
  expect(dataset).toMatchObject({ theme: "light", sidebar: "expanded" });
  savePreference("theme", "dark");
  expect(dataset.theme).toBe("dark");
  vi.unstubAllGlobals();
});

test("un cambio se guarda y llega a los componentes, también de otra pestaña", () => {
  function Theme() {
    return <p>{usePreference("theme")}</p>;
  }
  render(
    <>
      <KeepPreferences />
      <Theme />
    </>,
  );
  expect(screen.getByText("light")).toBeInTheDocument();

  act(() => savePreference("theme", "dark"));
  expect(screen.getByText("dark")).toBeInTheDocument();
  expect(localStorage.getItem("theme")).toBe("dark");

  localStorage.setItem("theme", "light");
  act(() => window.dispatchEvent(new Event("storage")));
  expect(screen.getByText("light")).toBeInTheDocument();
});

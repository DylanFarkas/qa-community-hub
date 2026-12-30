/** Lo que cada persona elige para ese navegador. Va en atributos de <html>. */
export type Preferences = {
  theme: "light" | "dark";
  sidebar: "expanded" | "collapsed";
};

export const DEFAULT_PREFERENCES: Preferences = {
  theme: "light",
  sidebar: "expanded",
};

/**
 * Pone en <html> lo guardado; si nunca se eligió un tema, el del sistema.
 * Su texto se copia en la página para que corra antes de pintarla, así que
 * no puede usar nada que esté fuera de ella.
 */
export function applyPreferences() {
  const { dataset } = document.documentElement;
  const saved = (name: string) => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  };

  let theme = saved("theme");
  if (theme !== "light" && theme !== "dark") {
    const isDark = matchMedia("(prefers-color-scheme: dark)").matches;
    theme = isDark ? "dark" : "light";
  }
  dataset.theme = theme;
  dataset.sidebar =
    saved("sidebar") === "collapsed" ? "collapsed" : "expanded";
}

export const PREFERENCES_SCRIPT = `(${applyPreferences.toString()})()`;

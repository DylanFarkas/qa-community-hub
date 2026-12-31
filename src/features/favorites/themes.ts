export type Theme = { id: number; name: string; position: number };

/** Junta lo de cada tema, en el orden de las categorías y sin cambiar el suyo. */
export function groupByTheme(
  saved: { id: number; theme: Theme }[],
): { theme: Theme; ids: number[] }[] {
  const groups = new Map<number, { theme: Theme; ids: number[] }>();
  for (const { id, theme } of saved) {
    const group = groups.get(theme.id);
    if (group) group.ids.push(id);
    else groups.set(theme.id, { theme, ids: [id] });
  }
  return [...groups.values()].sort(
    ({ theme: a }, { theme: b }) =>
      a.position - b.position || a.name.localeCompare(b.name, "es"),
  );
}

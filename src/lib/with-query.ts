/** Agrega a la dirección los parámetros que tengan valor. */
export function withQuery(
  path: string,
  params: Record<string, string | null>,
): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    if (value) query.set(name, value);
  }
  return query.size > 0 ? `${path}?${query}` : path;
}

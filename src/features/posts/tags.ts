// La base de datos hace lo mismo al guardar (private.tag_name y
// private.set_post_tags). Aquí sirve para avisar antes de enviar.
export const TAG_SLUG = /^[a-z0-9.][a-z0-9.+#/_-]*$/;

export const MAX_TAGS = 5;
export const MAX_TAG_LENGTH = 30;

function normalizeTag(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^[\s#]+/, "")
    .trim()
    .replace(/\s+/g, "-");
}

function tagSlug(name: string): string {
  return name.normalize("NFD").replace(/\p{M}/gu, "");
}

export function isValidTag(name: string): boolean {
  return [...name].length <= MAX_TAG_LENGTH && TAG_SLUG.test(tagSlug(name));
}

/** "API, Automatización #postman" -> ["api", "automatización", "postman"] */
export function parseTags(text: string): string[] {
  const bySlug = new Map<string, string>();
  for (const raw of text.split(/,|\s+(?=#)/)) {
    const name = normalizeTag(raw);
    const slug = tagSlug(name);
    if (name && !bySlug.has(slug)) bySlug.set(slug, name);
  }
  return [...bySlug.values()];
}

/** Sin repetir y de la más a la menos usada; si empatan, la que salió antes. */
export function mostUsed<T extends { slug: string }>(tags: T[]): T[] {
  const uses = new Map<string, { tag: T; count: number }>();
  for (const tag of tags) {
    const use = uses.get(tag.slug);
    if (use) use.count += 1;
    else uses.set(tag.slug, { tag, count: 1 });
  }
  return [...uses.values()]
    .sort((a, b) => b.count - a.count)
    .map(({ tag }) => tag);
}

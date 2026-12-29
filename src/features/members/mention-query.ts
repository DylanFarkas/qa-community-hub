export type MentionableMember = {
  username: string;
  fullName: string;
  avatarPath: string | null;
};

/** Mención que se está escribiendo: dónde empieza la "@" y qué la sigue. */
export type MentionQuery = { start: number; query: string };

const MAX_SUGGESTIONS = 5;

// La "@" cuenta en los mismos lugares que en src/lib/markdown-mentions.ts, pero
// se admiten tildes: se busca también por el nombre.
const TYPING = /(?<![\p{L}\p{N}@/.+-])@([\p{L}\p{N}.]{0,40})$/u;
const REST_OF_USERNAME = /^[\p{L}\p{N}]*(?:\.[\p{L}\p{N}]+)*/u;

export function findMentionQuery(
  text: string,
  caret: number,
): MentionQuery | null {
  // Una mención es corta: no hace falta revisar todo el texto en cada tecla.
  const from = Math.max(0, caret - 60);
  const match = TYPING.exec(text.slice(from, caret));
  return match && { start: from + match.index, query: match[1] };
}

/** "Pérez" -> "perez" */
function simplify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

/** Personas cuyo usuario, nombre o apellido empieza así. */
export function suggestMembers(
  members: MentionableMember[],
  query: string,
): MentionableMember[] {
  const wanted = simplify(query);
  const matches = members.filter(
    ({ username, fullName }) =>
      username.startsWith(wanted) ||
      simplify(fullName)
        .split(/\s+/)
        .some((word) => word.startsWith(wanted)),
  );
  // Ya está escrito completo: no queda nada que sugerir.
  if (matches.length === 1 && matches[0].username === wanted) return [];
  return matches.slice(0, MAX_SUGGESTIONS);
}

/** Qué parte del texto se reemplaza al elegir a alguien, y por qué. */
export function completeMention(
  text: string,
  { start, query }: MentionQuery,
  username: string,
): { start: number; end: number; replacement: string } {
  const caret = start + 1 + query.length;
  const end = caret + (REST_OF_USERNAME.exec(text.slice(caret))?.[0].length ?? 0);
  // Un espacio para seguir escribiendo, si no hay ya uno o un signo.
  const needsSpace = end === text.length || /[\p{L}\p{N}@]/u.test(text[end]);
  return { start, end, replacement: `@${username}${needsSpace ? " " : ""}` };
}

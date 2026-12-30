import type { Attachment } from "@/features/attachments/files";

export type Reply = {
  id: number;
  parentId: number | null;
  author: {
    id: string;
    fullName: string;
    username: string;
    avatarPath: string | null;
  };
  /** Null si se eliminó: en el hilo queda un aviso. */
  body: string | null;
  /** Lo eliminó un administrador, no su autor. */
  isModerated: boolean;
  attachments: Attachment[];
  createdAt: string;
  editedAt: string | null;
};

export type Comment = Reply & {
  /** El comentario al que contesta, si no contesta a la respuesta. */
  replyingTo: Reply | null;
};

export type Answer = Reply & { comments: Comment[] };

/**
 * Agrupa los mensajes por respuesta: primero la solución, si hay, y después las
 * demás en orden. Debajo de cada una, todos sus comentarios van seguidos y en
 * orden, aunque contesten a otro comentario: así el hilo no se estrecha hasta
 * ser ilegible en un móvil.
 *
 * Recibe los mensajes del más antiguo al más reciente.
 */
export function buildThread(
  replies: Reply[],
  solutionId: number | null = null,
): Answer[] {
  const answers: Answer[] = [];
  const byId = new Map<number, { reply: Reply; answer: Answer }>();

  for (const reply of replies) {
    if (reply.parentId === null) {
      const answer = { ...reply, comments: [] };
      if (reply.id === solutionId) answers.unshift(answer);
      else answers.push(answer);
      byId.set(reply.id, { reply, answer });
      continue;
    }
    // Un mensaje siempre es posterior a aquel al que contesta.
    const parent = byId.get(reply.parentId);
    if (!parent) continue;
    const { answer } = parent;
    answer.comments.push({
      ...reply,
      replyingTo: parent.reply.id === answer.id ? null : parent.reply,
    });
    byId.set(reply.id, { reply, answer });
  }
  return answers;
}

/** Quien publicó y quienes han escrito en el hilo, sin repetir. */
export function listParticipants<Person extends { id: string }>(
  author: Person,
  replies: { author: Person; body: string | null }[],
): Person[] {
  const people = new Map([[author.id, author]]);
  for (const reply of replies) {
    if (reply.body !== null && !people.has(reply.author.id)) {
      people.set(reply.author.id, reply.author);
    }
  }
  return [...people.values()];
}

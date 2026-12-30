import { isImage, type Attachment } from "@/features/attachments/files";
import type { QuestionStatus } from "@/features/posts/labels";
import type { PostSummary } from "@/features/posts/queries";
import type { Excerpt } from "@/lib/markdown-excerpt";

/** La respuesta que se muestra en el muro, debajo de la publicación. */
export type FeedAnswer = {
  id: number;
  text: string;
  isSolution: boolean;
  createdAt: string;
  author: { fullName: string; username: string; avatarPath: string | null };
};

/** Una publicación como aparece en el muro. */
export type FeedPost = PostSummary & {
  excerpt: Excerpt;
  /** La primera imagen o, si no hay, el primer archivo. */
  file: Attachment | null;
  /** La guardó en favoritos quien consulta. */
  isSaved: boolean;
  /** Null si está pendiente o nadie ha comentado el aporte. */
  answer: FeedAnswer | null;
  answerCount: number;
};

type AnswerChoice = {
  status: QuestionStatus | null;
  author: { id: string };
  solutionId: number | null;
  /** De la más antigua a la más reciente, sin las eliminadas. */
  answers: { id: number; authorId: string }[];
};

/** La solución; si no hay, lo último que dijo otra persona. */
export function chooseAnswer({
  status,
  author,
  solutionId,
  answers,
}: AnswerChoice): number | null {
  // Lo que agrega quien pregunta no es una respuesta: sigue esperando.
  if (status === "pending") return null;
  if (solutionId) return solutionId;
  const fromOthers = answers.findLast(({ authorId }) => authorId !== author.id);
  return (fromOthers ?? answers.at(-1))?.id ?? null;
}

export function chooseFile(files: Attachment[]): Attachment | null {
  return files.find(isImage) ?? files.at(0) ?? null;
}

import type { PostKind } from "@/features/posts/schemas";

/** Solo las preguntas tienen estado; lo calcula la base de datos. */
export type QuestionStatus = "pending" | "in_conversation" | "solved";

export const POST_KIND_LABELS: Record<PostKind, string> = {
  question: "Pregunta",
  contribution: "Aporte",
};

export const QUESTION_STATUS_LABELS: Record<QuestionStatus, string> = {
  pending: "Pendiente",
  in_conversation: "En conversación",
  solved: "Solucionada",
};

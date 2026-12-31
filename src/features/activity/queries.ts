import "server-only";
import { createClient } from "@/lib/supabase/server";

/** Preguntas de una semana, según en qué van hoy. */
export type QuestionWeek = {
  /** El lunes en que empieza: "2026-12-28". */
  startsOn: string;
  solved: number;
  inConversation: number;
  pending: number;
};

type Contribution = { posts: number; messages: number };

export type Activity = {
  posts: number;
  questions: number;
  pendingQuestions: number;
  solvedQuestions: number;
  duplicateQuestions: number;
  answers: number;
  comments: number;
  favorites: number;
  /** Null si ninguna pregunta tiene respuesta. */
  firstAnswerSeconds: number | null;
  activeMembers: number;
  participatingMembers: number;
  topMembers: (Contribution & {
    username: string;
    fullName: string;
    avatarPath: string | null;
  })[];
  topCategories: (Contribution & { name: string })[];
  /** Las últimas 12 semanas, hasta la actual. */
  weeks: QuestionWeek[];
  storage: { files: number; usedBytes: number; limitBytes: number };
};

/** Totales de la comunidad. Solo para admin: lo comprueba la base de datos. */
export async function getActivity(): Promise<Activity> {
  const supabase = await createClient();
  const [summary, members, categories, weeks, storage] = await Promise.all([
    supabase.rpc("activity_summary").single(),
    supabase.rpc("top_members"),
    supabase.rpc("top_categories"),
    supabase.rpc("questions_by_week"),
    supabase.rpc("storage_usage").single(),
  ]);
  if (
    summary.error ||
    members.error ||
    categories.error ||
    weeks.error ||
    storage.error
  ) {
    throw new Error("No se pudo leer la actividad", {
      cause:
        summary.error ??
        members.error ??
        categories.error ??
        weeks.error ??
        storage.error,
    });
  }

  const avatars = await supabase
    .from("profiles")
    .select("username, avatar_path")
    .in(
      "username",
      members.data.map(({ username }) => username),
    );
  if (avatars.error) {
    throw new Error("No se pudieron leer las fotografías", {
      cause: avatars.error,
    });
  }
  const avatarPaths = new Map(
    avatars.data.map(({ username, avatar_path }) => [username, avatar_path]),
  );

  return {
    posts: summary.data.posts,
    questions: summary.data.questions,
    pendingQuestions: summary.data.pending_questions,
    solvedQuestions: summary.data.solved_questions,
    duplicateQuestions: summary.data.duplicate_questions,
    answers: summary.data.answers,
    comments: summary.data.comments,
    favorites: summary.data.favorites,
    firstAnswerSeconds: summary.data.first_answer_seconds,
    activeMembers: summary.data.active_members,
    participatingMembers: summary.data.participating_members,
    topMembers: members.data.map(({ username, full_name, posts, messages }) => ({
      username,
      fullName: full_name,
      avatarPath: avatarPaths.get(username) ?? null,
      posts,
      messages,
    })),
    topCategories: categories.data,
    weeks: weeks.data.map(({ week, solved, in_conversation, pending }) => ({
      startsOn: week,
      solved,
      inConversation: in_conversation,
      pending,
    })),
    storage: {
      files: storage.data.files,
      usedBytes: storage.data.used_bytes,
      limitBytes: storage.data.limit_bytes,
    },
  };
}

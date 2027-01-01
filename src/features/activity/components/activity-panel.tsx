import { useId, type ReactNode } from "react";
import { QuestionsChart } from "@/features/activity/components/questions-chart";
import { describeAnswers, formatShare } from "@/features/activity/format";
import type { Activity } from "@/features/activity/queries";
import { formatFileSize } from "@/features/attachments/files";
import { MemberAvatar } from "@/features/members/components/member-avatar";
import { MemberLink } from "@/features/members/components/member-link";

export function ActivityPanel({ activity }: { activity: Activity }) {
  const {
    questions,
    solvedQuestions,
    comments,
    activeMembers,
    participatingMembers,
    storage,
  } = activity;

  return (
    <>
      <p className="mt-2 mb-9 max-w-[26em] text-xl/7 font-medium tracking-[-0.01em] text-pretty @2xl:text-2xl/8">
        {describeAnswers(
          questions,
          activity.pendingQuestions,
          activity.firstAnswerSeconds,
        )}
      </p>

      <QuestionsChart weeks={activity.weeks} />

      <section aria-label="Cifras" className={SECTION_CLASS}>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-6 @2xl:grid-cols-3">
          <Figure
            label="Solucionadas"
            value={formatShare(solvedQuestions, questions)}
            detail={`${solvedQuestions} de ${questions} ${questions === 1 ? "pregunta" : "preguntas"}`}
          />
          <Figure
            label="Participan"
            value={formatShare(participatingMembers, activeMembers)}
            detail={`${participatingMembers} de ${activeMembers} ${activeMembers === 1 ? "persona" : "personas"}`}
          />
          <Figure label="Publicaciones" value={activity.posts} />
          <Figure
            label="Respuestas"
            value={activity.answers}
            detail={`Y ${comments} ${comments === 1 ? "comentario" : "comentarios"}`}
          />
          <Figure
            label="En favoritos"
            value={activity.favorites}
            detail="Publicaciones y respuestas"
          />
          <Figure
            label="Preguntas repetidas"
            value={activity.duplicateQuestions}
            detail="Marcadas como duplicadas"
          />
        </dl>
      </section>

      <div className={`${SECTION_CLASS} grid gap-x-12 gap-y-9 @2xl:grid-cols-2`}>
        <Ranking
          title="Quienes más participan"
          rows={activity.topMembers.map((member) => ({
            ...member,
            key: member.username,
            name: <MemberLink member={member} />,
            icon: <MemberAvatar member={member} className="size-8 text-[0.6875rem]" />,
          }))}
        />
        <Ranking
          title="Categorías con más actividad"
          rows={activity.topCategories.map((category) => ({
            ...category,
            key: category.name,
            name: <span className="font-medium">{category.name}</span>,
          }))}
        />
      </div>

      <section aria-labelledby="storage" className={SECTION_CLASS}>
        <h2 id="storage" className="font-semibold">
          Almacenamiento
        </h2>
        <p className="mt-2 flex flex-wrap justify-between gap-x-3 text-sm/5">
          <span>
            {formatFileSize(storage.usedBytes)} de{" "}
            {formatFileSize(storage.limitBytes)}
          </span>
          <span className="text-muted-foreground">
            {storage.files} {storage.files === 1 ? "archivo" : "archivos"}
          </span>
        </p>
        <div
          aria-hidden
          className="mt-3 mb-2 h-2 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-brand forced-color-adjust-none"
            style={{ width: percent(storage.usedBytes, storage.limitBytes) }}
          />
        </div>
        <p className="text-[0.8125rem]/5 text-muted-foreground">
          Al llegar al tope no se pueden subir más archivos
        </p>
      </section>
    </>
  );
}

const SECTION_CLASS = "mt-9 border-t border-sidebar-border pt-8";

function percent(part: number, total: number): string {
  return `${Math.min(100, (100 * part) / total)}%`;
}

type FigureProps = { label: string; value: string | number; detail?: string };

function Figure({ label, value, detail }: FigureProps) {
  return (
    <div>
      <dt className="text-[0.8125rem]/5 text-muted-foreground">{label}</dt>
      <dd className="text-2xl/8 font-semibold tracking-[-0.01em] tabular-nums">
        {value}
      </dd>
      {detail && (
        <dd className="text-[0.8125rem]/5 text-muted-foreground">{detail}</dd>
      )}
    </div>
  );
}

type Row = {
  key: string;
  icon?: ReactNode;
  name: ReactNode;
  posts: number;
  messages: number;
};

function Ranking({ title, rows }: { title: string; rows: Row[] }) {
  const id = useId();
  const most = Math.max(...rows.map(({ posts, messages }) => posts + messages));

  return (
    <section aria-labelledby={id} className="min-w-0">
      <h2 id={id} className="mb-4 font-semibold">
        {title}
      </h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no hay actividad</p>
      ) : (
        <ol className="grid gap-4 text-sm/5">
          {rows.map(({ key, icon, name, posts, messages }) => (
            <li key={key} className="flex items-center gap-3">
              {icon}
              <div className="min-w-0 flex-1">
                <p className="wrap-anywhere">{name}</p>
                <p className="text-[0.8125rem]/5 text-muted-foreground tabular-nums">
                  {posts} {posts === 1 ? "publicación" : "publicaciones"} ·{" "}
                  {messages} {messages === 1 ? "mensaje" : "mensajes"}
                </p>
                <div
                  aria-hidden
                  className="mt-2 h-1 rounded-r-sm bg-foreground/25"
                  style={{ width: percent(posts + messages, most) }}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

import { useId, type ReactNode } from "react";
import { formatAverageTime, formatShare } from "@/features/activity/format";
import type { Activity } from "@/features/activity/queries";
import { formatFileSize } from "@/features/attachments/files";
import { MemberLink } from "@/features/members/components/member-link";

export function ActivityPanel({ activity }: { activity: Activity }) {
  const {
    questions,
    pendingQuestions,
    solvedQuestions,
    activeMembers,
    participatingMembers,
    storage,
  } = activity;
  const answered = questions - pendingQuestions;

  return (
    <>
      <Section title="Contenido">
        <Figures>
          <Figure label="Publicaciones" value={activity.posts} />
          <Figure
            label="Respuestas"
            value={activity.answers}
            detail={`Y ${activity.comments} ${activity.comments === 1 ? "comentario" : "comentarios"}`}
          />
          <Figure
            label="Guardadas en favoritos"
            value={activity.favorites}
            detail="Publicaciones y respuestas"
          />
          <Figure
            label="Integrantes que participan"
            value={formatShare(participatingMembers, activeMembers)}
            detail={`${participatingMembers} de ${activeMembers} con cuenta activa`}
          />
        </Figures>
      </Section>

      <Section title="Preguntas">
        <Figures>
          <Figure
            label="Respondidas"
            value={formatShare(answered, questions)}
            detail={`${answered} de ${questions}`}
          />
          <Figure
            label="Solucionadas"
            value={formatShare(solvedQuestions, questions)}
            detail={`${solvedQuestions} de ${questions}`}
          />
          <Figure label="Pendientes" value={pendingQuestions} />
          <Figure
            label="Repetidas"
            value={activity.duplicateQuestions}
            detail="Marcadas como duplicadas"
          />
          <Figure
            label="Primera respuesta"
            value={formatAverageTime(activity.firstAnswerSeconds)}
            detail="En promedio"
          />
        </Figures>
      </Section>

      <div className="grid gap-8 md:grid-cols-2">
        <Section title="Quienes más participan">
          <Ranking
            nameLabel="Integrante"
            rows={activity.topMembers.map((member) => ({
              key: member.username,
              name: <MemberLink member={member} />,
              ...member,
            }))}
          />
        </Section>
        <Section title="Categorías con más actividad">
          <Ranking
            nameLabel="Categoría"
            rows={activity.topCategories.map((category) => ({
              key: category.name,
              ...category,
            }))}
          />
        </Section>
      </div>

      <Section title="Almacenamiento">
        <p>
          {formatFileSize(storage.usedBytes)} de{" "}
          {formatFileSize(storage.limitBytes)} en {storage.files}{" "}
          {storage.files === 1 ? "archivo" : "archivos"} (
          {formatShare(storage.usedBytes, storage.limitBytes)})
        </p>
        <div aria-hidden className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary"
            style={{
              width: `${Math.min(100, (100 * storage.usedBytes) / storage.limitBytes)}%`,
            }}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          Al llegar al tope no se pueden subir más archivos.
        </p>
      </Section>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-3">
      <h2 id={id} className="text-lg font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Figures({ children }: { children: ReactNode }) {
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">{children}</dl>
  );
}

function Figure({
  label,
  value,
  detail,
}: {
  label: string;
  value: string | number;
  detail?: string;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border p-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold tracking-tight">{value}</dd>
      {detail && <dd className="text-sm text-muted-foreground">{detail}</dd>}
    </div>
  );
}

type Row = { key: string; name: ReactNode; posts: number; messages: number };

function Ranking({ nameLabel, rows }: { nameLabel: string; rows: Row[] }) {
  if (rows.length === 0) {
    return <p className="text-muted-foreground">Todavía no hay actividad.</p>;
  }
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b text-muted-foreground">
          <th scope="col" className="py-2 text-left font-normal">
            {nameLabel}
          </th>
          <th scope="col" className="py-2 pl-3 text-right font-normal">
            Publicaciones
          </th>
          <th scope="col" className="py-2 pl-3 text-right font-normal">
            Mensajes
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ key, name, posts, messages }) => (
          <tr key={key} className="border-b">
            <th scope="row" className="py-2 text-left font-medium break-words">
              {name}
            </th>
            <td className="py-2 pl-3 text-right tabular-nums">{posts}</td>
            <td className="py-2 pl-3 text-right tabular-nums">{messages}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { EmptyState } from "@/components/empty-state";
import { axisTicks } from "@/features/activity/format";
import type { QuestionWeek } from "@/features/activity/queries";
import { formatShortDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";

// De abajo hacia arriba. Lo que nadie ha respondido va sin relleno, con el
// mismo borde del círculo de "Pendiente": así no depende solo del color.
const SERIES = [
  {
    key: "solved",
    label: "Solucionadas",
    singular: "Solucionada",
    className: "bg-data-solved",
  },
  {
    key: "inConversation",
    label: "En conversación",
    singular: "En conversación",
    className: "bg-data-active",
  },
  {
    key: "pending",
    label: "Sin respuesta",
    singular: "Sin respuesta",
    className: "border-[1.5px] border-dashed border-data-pending",
  },
] as const;

const total = (week: QuestionWeek) =>
  week.solved + week.inConversation + week.pending;

/** "28 dic", el lunes en que empieza. */
const startOf = ({ startsOn }: QuestionWeek) =>
  formatShortDate(`${startsOn}T12:00:00-05:00`);

/** Las preguntas de cada semana, según en qué van hoy. */
export function QuestionsChart({ weeks }: { weeks: QuestionWeek[] }) {
  const titleId = useId();
  /** La semana cuyo detalle se ve, con el cursor o con el teclado. */
  const [shown, setShown] = useState<number | null>(null);
  /** La que recibe el foco al llegar con Tab. */
  const [reachable, setReachable] = useState(weeks.length - 1);

  const nameOf = (index: number) =>
    index === weeks.length - 1
      ? "Esta semana"
      : `Semana del ${startOf(weeks[index])}`;

  const max = Math.max(...weeks.map(total));
  const ticks = axisTicks(max);
  const top = ticks[ticks.length - 1];

  function move(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") return setShown(null);
    const next = {
      ArrowLeft: reachable - 1,
      ArrowRight: reachable + 1,
      Home: 0,
      End: weeks.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const column = event.currentTarget.children[next];
    if (column instanceof HTMLElement) column.focus();
  }

  return (
    <figure aria-labelledby={titleId}>
      <figcaption className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div>
          <h2 id={titleId} className="text-[1.0625rem]/6 font-semibold">
            En qué quedaron las preguntas
          </h2>
          <p className="text-[0.8125rem]/5 text-muted-foreground">
            Por semana, en las últimas {weeks.length}
          </p>
        </div>
        {max > 0 && (
          <ul className="flex flex-wrap gap-x-4 text-[0.8125rem]/6">
            {SERIES.map(({ key, label, className }) => (
              <li key={key} className="flex items-center gap-2">
                <Swatch className={className} />
                {label}
              </li>
            ))}
          </ul>
        )}
      </figcaption>

      {max === 0 ? (
        <EmptyState title="No hubo preguntas en estas semanas" />
      ) : (
        <>
          <div className="relative h-55 pl-7 @2xl:h-65">
            <div aria-hidden className="absolute inset-x-0 top-2 bottom-7">
              {ticks.map((tick) => (
                <div
                  key={tick}
                  style={{ bottom: `${(100 * tick) / top}%` }}
                  className={cn(
                    "absolute right-0 left-7 border-t",
                    tick > 0 && "border-border/50",
                  )}
                >
                  <span className="absolute -top-2 right-full mr-3 text-xs/4 text-muted-foreground tabular-nums">
                    {tick}
                  </span>
                </div>
              ))}
            </div>

            <div
              role="group"
              aria-label="Semanas. Muévete con las flechas"
              onKeyDown={move}
              onPointerLeave={() => setShown(null)}
              className="relative flex h-full pt-2"
            >
              {weeks.map((week, index) => (
                <button
                  key={week.startsOn}
                  type="button"
                  tabIndex={index === reachable ? 0 : -1}
                  aria-label={`${nameOf(index)}: ${describe(week)}`}
                  onPointerEnter={() => setShown(index)}
                  onFocus={() => {
                    setReachable(index);
                    setShown(index);
                  }}
                  onBlur={() => setShown(null)}
                  className="flex min-w-0 flex-1 cursor-default flex-col items-center rounded-md outline-none hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex w-full max-w-6 flex-1 flex-col-reverse gap-0.5 px-[12%] @2xl:px-0">
                    {SERIES.map(
                      ({ key, className }) =>
                        week[key] > 0 && (
                          <span
                            key={key}
                            style={{ height: `${(100 * week[key]) / top}%` }}
                            className={cn(
                              "block min-h-0 w-full forced-color-adjust-none last:rounded-t",
                              key === "pending" && "rounded",
                              className,
                            )}
                          />
                        ),
                    )}
                  </span>
                  <span
                    className={cn(
                      "h-7 shrink-0 pt-3 text-xs/4 whitespace-nowrap text-muted-foreground",
                      // Caben una de cada cuatro; con más ancho, una de cada dos.
                      index % 4 !== 0 && "invisible",
                      index % 4 === 2 && "@2xl:visible",
                    )}
                  >
                    {startOf(week)}
                  </span>
                </button>
              ))}
            </div>

            {shown !== null && (
              <WeekDetail
                title={nameOf(shown)}
                week={weeks[shown]}
                index={shown}
                count={weeks.length}
              />
            )}
          </div>

          <details className="mt-3 text-[0.8125rem]/5">
            <summary className="w-fit cursor-pointer rounded-md py-1 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              Ver como tabla
            </summary>
            <table className="mt-2 w-full text-right tabular-nums">
              <thead className="text-muted-foreground">
                <tr className="border-b *:py-2 *:pl-3 *:font-normal *:first:pl-0 *:first:text-left">
                  <th scope="col">Semana</th>
                  {SERIES.map(({ key, label }) => (
                    <th key={key} scope="col">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {weeks.map((week, index) => (
                  <tr
                    key={week.startsOn}
                    className="border-b border-sidebar-border *:py-2"
                  >
                    <th scope="row" className="text-left font-normal">
                      {nameOf(index)}
                    </th>
                    {SERIES.map(({ key }) => (
                      <td key={key}>{week[key]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </figure>
  );
}

function Swatch({ className }: { className: string }) {
  return (
    <span aria-hidden className={cn("size-3 shrink-0 rounded-[3px] forced-color-adjust-none", className)} />
  );
}

/** "3 solucionadas, 1 sin respuesta" */
function describe(week: QuestionWeek): string {
  const parts = SERIES.filter(({ key }) => week[key] > 0).map(
    ({ key, label, singular }) =>
      `${week[key]} ${(week[key] === 1 ? singular : label).toLowerCase()}`,
  );
  return parts.join(", ") || "sin preguntas";
}

type WeekDetailProps = {
  title: string;
  week: QuestionWeek;
  index: number;
  count: number;
};

/** Al lado de la columna, hacia donde queda más espacio. */
function WeekDetail({ title, week, index, count }: WeekDetailProps) {
  const isInFirstHalf = index < count / 2;
  const columnsBefore = isInFirstHalf ? index + 1 : count - index;
  const offset = `calc((100% - 1.75rem) * ${columnsBefore / count} + ${isInFirstHalf ? "2.25rem" : "0.5rem"})`;

  return (
    <div
      aria-hidden
      style={isInFirstHalf ? { left: offset } : { right: offset }}
      className="pointer-events-none absolute top-2 z-10 rounded-xl bg-popover p-3 text-[0.8125rem]/5 whitespace-nowrap shadow-xl ring-1 ring-sidebar-border"
    >
      <p className="text-muted-foreground">{title}</p>
      {total(week) === 0 && <p className="mt-1">Sin preguntas</p>}
      {SERIES.map(
        ({ key, label, singular, className }) =>
          week[key] > 0 && (
            <p key={key} className="mt-1 flex items-center gap-2">
              <Swatch className={className} />
              <span className="font-semibold tabular-nums">{week[key]}</span>
              {week[key] === 1 ? singular : label}
            </p>
          ),
      )}
    </div>
  );
}

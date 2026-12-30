"use client";

import { useRouter } from "next/navigation";
import { useEffect, useTransition, type FormEvent } from "react";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import {
  countFilters,
  filterParams,
  MAX_SEARCH_LENGTH,
  type PostFilters,
} from "@/features/posts/filters";
import {
  POST_KIND_LABELS,
  QUESTION_STATUS_LABELS,
} from "@/features/posts/labels";
import { feedPath } from "@/features/posts/paths";
import { focusPostSearch, POST_SEARCH_ID } from "@/features/posts/search-field";

type PostSearchProps = {
  filters: PostFilters;
  categories: { id: number; name: string }[];
  members: { username: string; fullName: string }[];
};

function toOptions(labels: Record<string, string>) {
  return Object.entries(labels).map(([value, label]) => ({ value, label }));
}

/** Sin JavaScript también funciona: es un formulario GET con la misma URL. */
export function PostSearch({ filters, categories, members }: PostSearchProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const values = filterParams(filters);
  const active = countFilters(filters);

  useEffect(() => {
    if (window.location.hash === `#${POST_SEARCH_ID}`) focusPostSearch();
  }, []);

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const params = Object.fromEntries(
      Object.keys(values).map((name) => [
        name,
        String(data.get(name) ?? "").trim(),
      ]),
    );
    startTransition(() => router.push(feedPath(null, params)));
  }

  return (
    <form
      id={POST_SEARCH_ID}
      role="search"
      method="get"
      action={feedPath(null)}
      onSubmit={search}
      className="flex flex-col gap-3"
    >
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <TextField
            label="Buscar"
            type="search"
            name="q"
            maxLength={MAX_SEARCH_LENGTH}
            defaultValue={values.q ?? ""}
          />
        </div>
        <Button type="submit" className="h-10 px-4" disabled={isPending}>
          {isPending ? "Buscando…" : "Buscar"}
        </Button>
      </div>
      <details open={active > 0}>
        <summary className="w-fit cursor-pointer text-sm font-medium">
          Filtros{active > 0 && ` (${active})`}
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <SelectField
            label="Tipo"
            name="kind"
            placeholder="Todos"
            allowEmpty
            options={toOptions(POST_KIND_LABELS)}
            defaultValue={values.kind ?? ""}
          />
          <SelectField
            label="Estado"
            name="status"
            placeholder="Todos"
            allowEmpty
            options={toOptions(QUESTION_STATUS_LABELS)}
            defaultValue={values.status ?? ""}
          />
          <SelectField
            label="Categoría"
            name="category"
            placeholder="Todas"
            allowEmpty
            options={categories.map(({ id, name }) => ({
              value: id,
              label: name,
            }))}
            defaultValue={values.category ?? ""}
          />
          <SelectField
            label="Autor"
            name="author"
            placeholder="Todo el equipo"
            allowEmpty
            options={members.map(({ username, fullName }) => ({
              value: username,
              label: fullName,
            }))}
            defaultValue={values.author ?? ""}
          />
          <TextField
            label="Desde"
            type="date"
            name="from"
            defaultValue={values.from ?? ""}
          />
          <TextField
            label="Hasta"
            type="date"
            name="to"
            defaultValue={values.to ?? ""}
          />
        </div>
      </details>
    </form>
  );
}

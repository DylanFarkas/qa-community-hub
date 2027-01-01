"use client";

import { SearchIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useOptimistic,
  useRef,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import { TabScroller } from "@/components/tab-scroller";
import { Button } from "@/components/ui/button";
import {
  FilterMenu,
  type FilterOptions,
} from "@/features/posts/components/filter-menu";
import { TAB_CLASS } from "@/features/posts/components/tab-class";
import {
  filterParams,
  MAX_SEARCH_LENGTH,
  type FilterParams,
  type PostFilters,
} from "@/features/posts/filters";
import { feedPath } from "@/features/posts/paths";
import { focusPostSearch, POST_SEARCH_ID } from "@/features/posts/search-field";
import { formatDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";

const TABS = [
  { label: "Todo", kind: null, status: null },
  { label: "Pendientes", kind: null, status: "pending" },
  { label: "En conversación", kind: null, status: "in_conversation" },
  { label: "Solucionadas", kind: null, status: "solved" },
  { label: "Aportes", kind: "contribution", status: null },
] as const;

type PostSearchProps = FilterOptions & {
  filters: PostFilters;
  /** Nombre de la etiqueta por la que se filtra; null si no existe. */
  tagName: string | null;
  /** Preguntas del equipo que esperan respuesta. */
  pendingCount: number;
  /** Los resultados. */
  children: ReactNode;
};

/**
 * Buscador, pestañas y filtros del muro. Todo queda en la dirección, para
 * poder compartirla o volver atrás.
 */
export function PostSearch({
  filters,
  tagName,
  pendingCount,
  categories,
  members,
  children,
}: PostSearchProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const [isPending, startTransition] = useTransition();
  // Lo elegido se marca enseguida, mientras llegan los resultados.
  const [shown, setShown] = useOptimistic(filterParams(filters));

  useEffect(() => {
    if (window.location.hash === `#${POST_SEARCH_ID}`) focusPostSearch();
  }, []);

  // "/" lleva al buscador, salvo que se esté escribiendo o haya algo abierto.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      const { target } = event;
      if (
        target instanceof Element &&
        target.closest("input, textarea, select, [contenteditable], [role=dialog], [role=menu]")
      ) {
        return;
      }
      event.preventDefault();
      focusPostSearch();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  // El texto cambia con la dirección, por ejemplo al volver atrás, salvo que
  // en el campo haya algo distinto que todavía no se busca.
  const text = filters.q ?? "";
  const lastText = useRef(text);
  useEffect(() => {
    const input = inputRef.current;
    if (input?.value.trim() === lastText.current) input.value = text;
    lastText.current = text;
  }, [text]);

  function apply(changes: Partial<FilterParams>) {
    const q = inputRef.current?.value.trim() || null;
    const next = { ...shown, q, ...changes };
    startTransition(() => {
      setShown(next);
      router.push(feedPath(null, next), { scroll: false });
    });
  }

  function search(event: FormEvent) {
    event.preventDefault();
    apply({});
    // Cierra el teclado del móvil, que taparía los resultados.
    if (window.matchMedia("(pointer: coarse)").matches) {
      inputRef.current?.blur();
    }
  }

  /** Sin texto no hay nada que buscar: vuelve a mostrar todo. */
  function clearText() {
    const input = inputRef.current;
    if (!input) return;
    input.value = "";
    input.focus();
    if (shown.q) apply({});
  }

  const chips = activeFilters(shown, { categories, members, tagName });
  // El total es de todo el equipo: con otros filtros no coincidiría.
  const showsCount = pendingCount > 0 && chips.length === 0 && !shown.q;

  return (
    <>
      <div className="flex flex-col gap-4">
        {/* Antes de que cargue JavaScript también funciona, con la misma URL. */}
        <form
          id={POST_SEARCH_ID}
          role="search"
          method="get"
          action={feedPath(null)}
          onSubmit={search}
          className="relative"
        >
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute top-4.25 left-4.5 size-4.5 stroke-[1.75] text-muted-foreground"
          />
          <input
            ref={inputRef}
            type="search"
            name="q"
            aria-label="Buscar"
            aria-keyshortcuts="/"
            placeholder="Busca una pregunta o un tema"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={MAX_SEARCH_LENGTH}
            defaultValue={text}
            onChange={(event) => {
              if (event.target.value === "") clearText();
            }}
            className="peer h-13 w-full rounded-[14px] bg-card pr-4 pl-12 text-base shadow-[0_1px_2px_oklch(0.2_0.02_255/4%)] ring-1 ring-sidebar-border outline-none not-placeholder-shown:pr-34 placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring dark:shadow-none [&::-webkit-search-cancel-button]:hidden"
          />
          <div className="absolute top-2 right-2 flex gap-1 peer-placeholder-shown:hidden">
            <Button
              variant="ghost"
              size="icon-lg"
              aria-label="Borrar el texto"
              onClick={clearText}
              className="rounded-md text-muted-foreground"
            >
              <XIcon aria-hidden />
            </Button>
            <Button
              type="submit"
              variant="secondary"
              size="lg"
              className="rounded-md px-3"
            >
              Buscar
            </Button>
          </div>
          {Object.entries(shown).map(
            ([name, value]) =>
              name !== "q" &&
              value && (
                <input key={name} type="hidden" name={name} value={value} />
              ),
          )}
        </form>

        <div className="flex items-start gap-2">
          <TabScroller
            current={`${shown.kind} ${shown.status}`}
            aria-label="Mostrar"
            // En el móvil pasan a otra línea, para que se vean todas.
            className="min-w-0 flex-1 gap-1 @max-[530px]/page:flex-wrap @min-[531px]/page:gap-0.5 @min-[531px]/page:mask-r-from-[calc(100%-1.5rem)] @min-[531px]/page:pr-4"
          >
            {TABS.map(({ label, kind, status }) => (
              <Link
                key={label}
                href={feedPath(null, { ...shown, kind, status })}
                aria-current={
                  // El estado ya dice que es una pregunta.
                  shown.status === status && (status || shown.kind === kind)
                    ? "true"
                    : undefined
                }
                onNavigate={(event) => {
                  event.preventDefault();
                  apply({ kind, status });
                }}
                className={cn(
                  TAB_CLASS,
                  "@max-[530px]/page:grow @max-[530px]/page:justify-center @max-[530px]/page:px-1.5 @max-[530px]/page:text-[0.8125rem] @max-[530px]/page:not-aria-[current]:bg-well @min-[861px]/page:@max-[980px]/page:px-2",
                )}
              >
                {label}
                {status === "pending" && showsCount && (
                  <span className="text-[0.8125rem] font-normal tabular-nums opacity-75">
                    {pendingCount}
                  </span>
                )}
              </Link>
            ))}
          </TabScroller>
          <FilterMenu
            values={shown}
            onChange={apply}
            buttonRef={filterButtonRef}
            categories={categories}
            members={members}
          />
        </div>

        {chips.length > 0 && (
          <ul aria-label="Filtros activos" className="flex flex-wrap gap-2">
            {chips.map(({ name, label }) => (
              <li key={name}>
                <button
                  type="button"
                  aria-label={`Quitar filtro: ${label}`}
                  onClick={() => {
                    // Este botón va a desaparecer.
                    filterButtonRef.current?.focus();
                    apply({ [name]: null });
                  }}
                  className="flex h-8 items-center gap-2 rounded-lg bg-accent px-2 text-[0.8125rem] text-link transition-colors outline-none hover:bg-well focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {label}
                  <XIcon aria-hidden className="size-4 stroke-[1.75]" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div
        aria-busy={isPending}
        className={cn(
          "flex flex-col gap-6 transition-opacity",
          isPending && "opacity-60",
        )}
      >
        {children}
      </div>
    </>
  );
}

/** Los filtros puestos que no se ven en las pestañas, con su texto. */
function activeFilters(
  { kind, status, category, tag, author, from, to }: FilterParams,
  {
    categories,
    members,
    tagName,
  }: FilterOptions & Pick<PostSearchProps, "tagName">,
): { name: keyof FilterParams; label: string }[] {
  const chips: { name: keyof FilterParams; label: string }[] = [];
  if (kind === "question" && !status) {
    chips.push({ name: "kind", label: "Preguntas" });
  }
  if (category) {
    const match = categories.find(({ id }) => String(id) === category);
    chips.push({ name: "category", label: match?.name ?? "Otra categoría" });
  }
  if (tag) chips.push({ name: "tag", label: `#${tagName ?? tag}` });
  if (author) {
    const match = members.find(({ username }) => username === author);
    chips.push({ name: "author", label: match?.fullName ?? `@${author}` });
  }
  if (from) chips.push({ name: "from", label: `Desde el ${formatDay(from)}` });
  if (to) chips.push({ name: "to", label: `Hasta el ${formatDay(to)}` });
  return chips;
}

/** Un día de Colombia: "29 de diciembre de 2026". */
function formatDay(day: string): string {
  return formatDate(`${day}T12:00:00-05:00`);
}

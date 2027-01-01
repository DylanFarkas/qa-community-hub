"use client";

import { XIcon } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type Ref } from "react";
import { FormField } from "@/components/form-field";
import { MAX_TAGS, parseTags } from "@/features/posts/tags";

/**
 * Etiquetas que se agregan con Enter, con una coma o al salir del campo. Su
 * valor es el mismo texto separado por comas que se envía al guardar.
 */
export function TagsField({
  ref,
  value,
  onChange,
  error,
  disabled,
}: {
  /** El campo donde se escribe, para poder enfocarlo. */
  ref: Ref<HTMLInputElement>;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled: boolean;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState("");
  const tags = parseTags(value);

  function change(next: string[]) {
    onChange(parseTags(next.join()).join(", "));
  }

  function add(text: string) {
    if (text.trim()) change([...tags, text]);
  }

  function remove(tag: string) {
    change(tags.filter((other) => other !== tag));
    // El botón desaparece: el foco no debe perderse.
    boxRef.current?.querySelector("input")?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      // No envía el formulario: aquí Enter agrega.
      event.preventDefault();
      add(draft);
      setDraft("");
    } else if (event.key === "Backspace" && !draft && tags.length > 0) {
      event.preventDefault();
      change(tags.slice(0, -1));
    }
  }

  return (
    <FormField label="Etiquetas (opcional)" error={error}>
      {({ "aria-describedby": describedBy, ...control }) => (
        <div
          ref={boxRef}
          className="flex min-h-10 flex-wrap items-center gap-1 rounded-lg border border-input bg-card p-1 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-aria-invalid:border-destructive dark:bg-input/30"
        >
          {tags.length > 0 && (
            <ul aria-label="Etiquetas elegidas" className="contents">
              {tags.map((tag) => (
                <li
                  key={tag}
                  className="flex min-h-7 max-w-full items-center rounded-md bg-muted pl-2.5 text-[0.8125rem]/5 text-foreground"
                >
                  <span className="min-w-0 wrap-anywhere">{tag}</span>
                  <button
                    type="button"
                    aria-label={`Quitar ${tag}`}
                    disabled={disabled}
                    onClick={() => remove(tag)}
                    className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none"
                  >
                    <XIcon aria-hidden className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <input
            ref={ref}
            {...control}
            aria-describedby={[`${control.id}-help`, describedBy]
              .filter(Boolean)
              .join(" ")}
            value={draft}
            placeholder={
              tags.length === 0
                ? "postman, api, c#"
                : tags.length < MAX_TAGS
                  ? "Agregar"
                  : undefined
            }
            autoComplete="off"
            autoCapitalize="none"
            enterKeyHint="done"
            disabled={disabled}
            onChange={({ currentTarget }) => {
              const parts = currentTarget.value.split(",");
              // Lo que sigue a la última coma todavía se está escribiendo.
              setDraft(parts.pop()!.trimStart());
              add(parts.join());
            }}
            onKeyDown={onKeyDown}
            onBlur={() => {
              add(draft);
              setDraft("");
            }}
            className="h-7 min-w-20 flex-1 bg-transparent px-1.5 text-base outline-none placeholder:text-muted-foreground md:text-sm"
          />
          <span id={`${control.id}-help`} hidden>
            Hasta {MAX_TAGS}. Escribe una y presiona Enter o coma.
          </span>
        </div>
      )}
    </FormField>
  );
}

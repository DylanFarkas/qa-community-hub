"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
} from "react";
import { FormField, type FormFieldProps } from "@/components/form-field";
import { Textarea } from "@/components/ui/textarea";
import { MemberAvatar } from "@/features/members/components/member-avatar";
import {
  completeMention,
  findMentionQuery,
  suggestMembers,
  type MentionableMember,
  type MentionQuery,
} from "@/features/members/mention-query";
import { cn } from "@/lib/utils";

type MentionTextareaFieldProps = Omit<ComponentProps<typeof Textarea>, "id"> &
  FormFieldProps;

/** MentionTextarea con su etiqueta, ayuda y error. */
export function MentionTextareaField({
  label,
  description,
  error,
  ...props
}: MentionTextareaFieldProps) {
  return (
    <FormField label={label} description={description} error={error}>
      {(control) => <MentionTextarea {...control} {...props} />}
    </FormField>
  );
}

/**
 * Campo de texto largo que sugiere personas al escribir "@". Si no se pueden
 * cargar, funciona como un campo normal.
 */
export function MentionTextarea({
  onChange,
  onFocus,
  onBlur,
  ...props
}: ComponentProps<typeof Textarea>) {
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [members, setMembers] = useState<MentionableMember[]>();
  const [mention, setMention] = useState<(MentionQuery & { top: number }) | null>(
    null,
  );
  /** Dónde empieza la que se cerró con Escape o ya se completó. */
  const [closedAt, setClosedAt] = useState<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const suggestions =
    members && mention && mention.start !== closedAt
      ? suggestMembers(members, mention.query)
      : [];
  const isOpen = suggestions.length > 0;
  const optionId = (index: number) => `${listId}-${index}`;

  useEffect(() => {
    // En un móvil, el teclado puede taparla.
    if (isOpen) listRef.current?.scrollIntoView({ block: "nearest" });
  }, [isOpen]);

  function loadMembers() {
    if (members) return;
    import("@/features/members/mentionable-members")
      .then(({ loadMentionableMembers }) => loadMentionableMembers())
      .then(setMembers)
      .catch(() => {});
  }

  function updateMention(textarea: HTMLTextAreaElement) {
    const { value, selectionStart, selectionEnd } = textarea;
    const found =
      selectionStart === selectionEnd
        ? findMentionQuery(value, selectionStart)
        : null;
    if (found?.start === mention?.start && found?.query === mention?.query) {
      return;
    }
    setMention(found && { ...found, top: lineBottom(textarea, found.start) });
    setActiveIndex(0);
    if (found?.start !== closedAt) setClosedAt(null);
  }

  function choose(member: MentionableMember) {
    const textarea = textareaRef.current;
    if (!textarea || !mention) return;
    const { start, end, replacement } = completeMention(
      textarea.value,
      mention,
      member.username,
    );
    textarea.setRangeText(replacement, start, end, "end");
    // Para que el formulario se entere del cambio.
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    // Seguida de un signo, el cursor queda junto a la mención ya completa.
    if (!replacement.endsWith(" ")) setClosedAt(start);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Mientras se compone un carácter, las teclas son del teclado del sistema.
    if (!isOpen || !mention || event.nativeEvent.isComposing) return;
    const { length } = suggestions;

    switch (event.key) {
      case "ArrowDown":
        setActiveIndex((activeIndex + 1) % length);
        break;
      case "ArrowUp":
        setActiveIndex((activeIndex - 1 + length) % length);
        break;
      case "Enter":
      case "Tab":
        if (event.shiftKey) return;
        choose(suggestions[activeIndex]);
        break;
      case "Escape":
        setClosedAt(mention.start);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  return (
    <div className="relative">
      <Textarea
        {...props}
        aria-autocomplete="list"
        aria-controls={isOpen ? listId : undefined}
        aria-activedescendant={isOpen ? optionId(activeIndex) : undefined}
        onChange={(event) => {
          onChange?.(event);
          updateMention(event.currentTarget);
        }}
        onSelect={(event) => updateMention(event.currentTarget)}
        onFocus={(event) => {
          textareaRef.current = event.currentTarget;
          onFocus?.(event);
          loadMembers();
        }}
        onBlur={(event) => {
          onBlur?.(event);
          setMention(null);
        }}
        onKeyDown={onKeyDown}
      />
      {isOpen && mention && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Personas para mencionar"
          style={{ top: mention.top }}
          className="absolute left-0 z-10 mt-1 w-full scroll-my-4 rounded-[14px] bg-popover p-1.5 text-popover-foreground shadow-xl ring-1 ring-sidebar-border sm:w-80"
        >
          {suggestions.map((member, index) => (
            <li
              key={member.username}
              id={optionId(index)}
              role="option"
              aria-selected={index === activeIndex}
              // Sin esto, el campo perdería el foco antes del clic.
              onMouseDown={(event) => event.preventDefault()}
              onMouseMove={() => setActiveIndex(index)}
              onClick={() => choose(member)}
              className={cn(
                "flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm",
                index === activeIndex && "bg-muted",
              )}
            >
              <MemberAvatar member={member} />
              <span className="min-w-0">
                <span className="block truncate font-medium">
                  {member.fullName}
                </span>
                <span className="block truncate text-[13px] text-muted-foreground">
                  @{member.username}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <span role="status" className="sr-only">
        {isOpen &&
          `${suggestions.length} ${suggestions.length === 1 ? "persona" : "personas"} para mencionar. Elige con las flechas y Enter.`}
      </span>
    </div>
  );
}

const MIRRORED_STYLES = [
  "font",
  "letterSpacing",
  "padding",
  "borderWidth",
  "borderStyle",
  "tabSize",
] as const;

/**
 * Distancia desde el borde superior del campo hasta debajo de la línea de esa
 * posición. El navegador no la da: se mide en una copia invisible del texto.
 */
function lineBottom(textarea: HTMLTextAreaElement, position: number): number {
  const styles = getComputedStyle(textarea);
  const copy = document.createElement("div");
  for (const name of MIRRORED_STYLES) copy.style[name] = styles[name];
  Object.assign(copy.style, {
    position: "absolute",
    visibility: "hidden",
    boxSizing: "border-box",
    width: `${textarea.offsetWidth}px`,
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
  });
  const marker = document.createElement("span");
  marker.textContent = "@";
  copy.append(textarea.value.slice(0, position), marker);
  document.body.append(copy);
  const bottom = marker.offsetTop + marker.offsetHeight - textarea.scrollTop;
  copy.remove();
  return Math.min(Math.max(bottom, 0), textarea.offsetHeight);
}

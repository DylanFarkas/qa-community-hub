"use client";

import { Toolbar } from "@base-ui/react/toolbar";
import {
  AtSignIcon,
  BoldIcon,
  CodeIcon,
  LinkIcon,
  ListIcon,
  SquareCodeIcon,
  TableIcon,
  TextQuoteIcon,
  type LucideIcon,
} from "lucide-react";
import { formatMarkdown, type MarkdownFormat } from "@/lib/markdown-format";

const GROUPS: { format: MarkdownFormat; label: string; Icon: LucideIcon }[][] =
  [
    [
      { format: "bold", label: "Negrita", Icon: BoldIcon },
      { format: "code", label: "Código", Icon: CodeIcon },
      { format: "codeBlock", label: "Bloque de código", Icon: SquareCodeIcon },
    ],
    [
      { format: "list", label: "Lista", Icon: ListIcon },
      { format: "quote", label: "Cita", Icon: TextQuoteIcon },
      { format: "table", label: "Tabla", Icon: TableIcon },
      { format: "link", label: "Enlace", Icon: LinkIcon },
    ],
    [{ format: "mention", label: "Mencionar", Icon: AtSignIcon }],
  ];

/** Botones que dan formato al texto del campo con ese id. */
export function MarkdownToolbar({
  textareaId,
  disabled,
}: {
  textareaId: string;
  disabled: boolean;
}) {
  function apply(format: MarkdownFormat) {
    const textarea = document.getElementById(textareaId);
    if (!(textarea instanceof HTMLTextAreaElement)) return;
    const { value, selectionStart, selectionEnd } = textarea;
    const { start, end, text, selection } = formatMarkdown(
      format,
      value,
      selectionStart,
      selectionEnd,
    );
    textarea.focus();
    textarea.setSelectionRange(start, end);
    // Así se puede deshacer; setRangeText borra ese historial.
    if (!document.execCommand("insertText", false, text)) {
      textarea.setRangeText(text, start, end, "end");
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
    }
    textarea.setSelectionRange(...selection);
  }

  return (
    <Toolbar.Root
      aria-label="Formato"
      aria-controls={textareaId}
      disabled={disabled}
      className="flex flex-wrap items-center"
    >
      {GROUPS.map((tools, index) => (
        <Toolbar.Group key={index} className="flex items-center">
          {index > 0 && (
            <Toolbar.Separator className="mx-0.5 h-4 w-px bg-border @sm:mx-1.5" />
          )}
          {tools.map(({ format, label, Icon }) => (
            <Toolbar.Button
              key={format}
              aria-label={label}
              title={label}
              onClick={() => apply(format)}
              className="grid h-9 w-8 place-items-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-disabled:pointer-events-none data-disabled:opacity-50 @sm:w-9"
            >
              <Icon aria-hidden className="size-[18px] stroke-[1.75]" />
            </Toolbar.Button>
          ))}
        </Toolbar.Group>
      ))}
    </Toolbar.Root>
  );
}

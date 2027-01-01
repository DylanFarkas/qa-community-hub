"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { AttachmentsButton } from "@/features/attachments/components/attachments-button";
import { ChosenFiles } from "@/features/attachments/components/chosen-files";
import { useAttachments } from "@/features/attachments/components/use-attachments";
import type {
  Attachment,
  FileReference,
} from "@/features/attachments/files";
import { MentionTextarea } from "@/features/members/components/mention-textarea";
import { replySchema, type ReplyValues } from "@/features/replies/schemas";
import type { ActionResult } from "@/lib/action-result";
import { applyActionErrors } from "@/lib/apply-action-errors";
import { submitAction } from "@/lib/submit-action";
import { cn } from "@/lib/utils";

type ReplyFormProps<T> = {
  /** También es la ayuda que se ve con el campo vacío. */
  label: string;
  submitLabel: string;
  defaultBody?: string;
  defaultAttachments?: Attachment[];
  /** Para los formularios que se abren con un botón. */
  autoFocus?: boolean;
  /** Si no, es una sola línea hasta que recibe el foco. */
  startsOpen?: boolean;
  action: (
    values: ReplyValues,
    files: FileReference[],
  ) => Promise<ActionResult<T>>;
  /** Se ejecuta en una transición, cuando ya se guardó. */
  onSaved: (data: T) => void;
  onCancel?: () => void;
};

/** Campo para escribir un mensaje, con sus botones en el mismo recuadro. */
export function ReplyForm<T>({
  label,
  submitLabel,
  defaultBody = "",
  defaultAttachments,
  autoFocus = false,
  startsOpen = autoFocus,
  action,
  onSaved,
  onCancel,
}: ReplyFormProps<T>) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [isOpen, setIsOpen] = useState(startsOpen);
  const [isBusy, startTransition] = useTransition();
  const { register, handleSubmit, setError, setFocus, reset, formState } =
    useForm<ReplyValues>({
      resolver: zodResolver(replySchema),
      defaultValues: { body: defaultBody },
    });
  const { errors } = formState;
  const attachments = useAttachments(defaultAttachments);

  useEffect(() => {
    if (autoFocus) setFocus("body");
  }, [autoFocus, setFocus]);

  useEffect(() => {
    // Al crecer, los botones pueden quedar por debajo de la pantalla.
    if (isOpen && formRef.current?.contains(document.activeElement)) {
      formRef.current.scrollIntoView({ block: "nearest" });
    }
  }, [isOpen]);

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const files = await attachments.upload();
      if (!files) return;
      const result = await submitAction(() => action(values, files));
      if (!result.ok) {
        applyActionErrors(setError, result, ["body"]);
        return;
      }
      // En otra transición, para que ocurra con el hilo ya actualizado.
      startTransition(() => {
        reset();
        attachments.reset();
        setIsOpen(false);
        onSaved(result.data);
      });
    });
  });

  return (
    <form
      ref={formRef}
      method="post"
      onSubmit={onSubmit}
      onPaste={attachments.onPaste}
      onFocus={() => setIsOpen(true)}
      noValidate
      className="@container scroll-my-6 rounded-[14px] ring-1 ring-input transition-shadow has-[textarea:focus]:ring-2 has-[textarea:focus]:ring-ring has-[textarea[aria-invalid=true]]:ring-destructive"
    >
      <label htmlFor={`${id}-body`} className="sr-only">
        {label}
      </label>
      <MentionTextarea
        id={`${id}-body`}
        placeholder={label}
        rows={1}
        aria-invalid={Boolean(errors.body)}
        aria-describedby={`${id}-help ${id}-warning ${id}-error`}
        className={cn(
          "max-h-96 resize-none rounded-[14px] border-0 bg-transparent px-4 py-3 text-base/6 focus-visible:ring-0 aria-invalid:ring-0 md:text-[0.9375rem]/6 dark:bg-transparent",
          isOpen ? "min-h-21" : "min-h-12",
        )}
        {...register("body")}
      />
      <div className="flex flex-col gap-2 px-4 pb-2 empty:hidden">
        <FieldError id={`${id}-error`}>{errors.body?.message}</FieldError>
        <FieldError>{attachments.error}</FieldError>
        <FieldError>{errors.root?.serverError?.message}</FieldError>
      </div>
      <div hidden={!isOpen}>
        <div className="px-3 pb-2 empty:hidden">
          <ChosenFiles attachments={attachments} disabled={isBusy} />
        </div>
        <div className="flex items-center gap-2 px-2 pb-2">
          <AttachmentsButton attachments={attachments} disabled={isBusy} />
          <p
            id={`${id}-help`}
            className={cn(
              "min-w-0 text-[0.8125rem]/[1.125rem] text-muted-foreground",
              onCancel && "hidden @md:block",
            )}
          >
            Markdown y @ para mencionar
          </p>
          <div className="ml-auto flex shrink-0 gap-1">
            {onCancel && (
              <Button
                type="button"
                variant="ghost"
                size="lg"
                className="px-3"
                disabled={isBusy}
                onClick={onCancel}
              >
                Cancelar
              </Button>
            )}
            <Button type="submit" size="lg" className="px-3.5" disabled={isBusy}>
              {isBusy ? "Guardando…" : submitLabel}
            </Button>
          </div>
        </div>
        <p
          id={`${id}-warning`}
          className="border-t border-sidebar-border px-4 py-2 text-[0.8125rem]/[1.125rem] text-muted-foreground"
        >
          Sin datos de clientes, credenciales ni información interna del banco
        </p>
      </div>
    </form>
  );
}

"use client";

import { ANSWER_FORM_ID } from "@/features/posts/paths";
import { createReply } from "@/features/replies/actions";
import { ReplyForm } from "@/features/replies/components/reply-form";
import { useMessageFocus } from "@/features/replies/components/use-message-focus";

export function AnswerForm({
  postId,
  startsOpen,
}: {
  postId: number;
  startsOpen: boolean;
}) {
  const focusMessage = useMessageFocus();

  return (
    <div id={ANSWER_FORM_ID} className="mt-3">
      <ReplyForm
        label="Escribe una respuesta"
        submitLabel="Responder"
        startsOpen={startsOpen}
        action={(values, files) =>
          createReply({ postId, parentId: null }, values, files)
        }
        onSaved={({ id }) => focusMessage(id)}
      />
    </div>
  );
}

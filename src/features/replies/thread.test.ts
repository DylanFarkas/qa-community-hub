import { expect, it } from "vitest";
import { buildThread, type Reply } from "./thread";

function reply(id: number, parentId: number | null): Reply {
  return {
    id,
    parentId,
    author: { id: `autor-${id}`, fullName: `Persona ${id}`, username: `p${id}`, avatarPath: null },
    body: "Texto",
    isModerated: false,
    createdAt: "2026-12-29T12:00:00+00:00",
    editedAt: null,
    attachments: [],
  };
}

it("agrupa los comentarios por respuesta, en orden, y dice a cuál contestan", () => {
  const thread = buildThread([
    reply(1, null),
    reply(2, null),
    reply(3, 1),
    reply(4, 2),
    reply(5, 3),
    reply(6, 1),
    reply(7, 5),
  ]);

  expect(
    thread.map(({ id, comments }) => [
      id,
      comments.map((comment) => [comment.id, comment.replyingTo?.id ?? null]),
    ]),
  ).toEqual([
    [
      1,
      [
        [3, null],
        [5, 3],
        [6, null],
        [7, 5],
      ],
    ],
    [2, [[4, null]]],
  ]);
});

it("un hilo muy profundo no agota la memoria", () => {
  const replies = Array.from({ length: 20_000 }, (_, index) =>
    reply(index + 1, index || null),
  );
  const [answer] = buildThread(replies);

  expect(answer.comments).toHaveLength(19_999);
});

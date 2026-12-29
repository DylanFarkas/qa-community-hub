import { expect, it } from "vitest";
import { parsePostReference } from "./paths";

it.each([
  ["42", 42],
  [" 42 ", 42],
  ["/posts/42", 42],
  ["https://hub.example/posts/42", 42],
  ["http://localhost:3000/posts/42?x=1#message-7", 42],
  ["https://hub.example/posts/42/edit", 42],
  ["", null],
  ["0", null],
  ["hola", null],
  ["https://hub.example/members/42", null],
  ["https://hub.example/posts/new", null],
  ["https://hub.example/posts/42abc", null],
])("reconoce la publicación en %j", (text, id) => {
  expect(parsePostReference(text)).toBe(id);
});

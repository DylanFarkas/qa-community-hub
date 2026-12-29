import { describe, expect, it } from "vitest";
import {
  completeMention,
  findMentionQuery,
  suggestMembers,
} from "./mention-query";

/** El cursor se marca con "|". */
function at(marked: string) {
  const caret = marked.indexOf("|");
  return { text: marked.replace("|", ""), caret };
}

function find(marked: string) {
  const { text, caret } = at(marked);
  return findMentionQuery(text, caret);
}

describe("findMentionQuery", () => {
  it.each([
    ["@|", 0, ""],
    ["@Mak|", 0, "Mak"],
    ["Hola @mak|, mira", 5, "mak"],
    ["(@mak|", 1, "mak"],
    ["uno\n@makarena.f|", 4, "makarena.f"],
    ["@Pér|", 0, "Pér"],
    ["@ma|karena", 0, "ma"],
    [`${"a ".repeat(500)}@mak|`, 1000, "mak"],
  ])("%j", (marked, start, query) => {
    expect(find(marked)).toEqual({ start, query });
  });

  it.each(["|", "Hola|", "ana@banco|", "@mak |", "@@mak|", "x.com/@mak|", "|@mak"])(
    "no hay mención en %j",
    (marked) => {
      expect(find(marked)).toBeNull();
    },
  );
});

const members = [
  { username: "ana.maria.perez", fullName: "Ana María Pérez" },
  { username: "beto.anaya", fullName: "Beto Anaya" },
  { username: "makarena.farkas", fullName: "Makarena Farkas" },
  { username: "makarena.farkas2", fullName: "Makarena Farkas" },
].map((member) => ({ ...member, avatarPath: null }));

function suggest(query: string) {
  return suggestMembers(members, query).map(({ username }) => username);
}

describe("suggestMembers", () => {
  it("busca por nombre, apellido y usuario, sin tildes ni mayúsculas", () => {
    expect(suggest("Mak")).toEqual(["makarena.farkas", "makarena.farkas2"]);
    expect(suggest("pér")).toEqual(["ana.maria.perez"]);
    expect(suggest("PEREZ")).toEqual(["ana.maria.perez"]);
    expect(suggest("ana.m")).toEqual(["ana.maria.perez"]);
    expect(suggest("ana")).toEqual(["ana.maria.perez", "beto.anaya"]);
    expect(suggest("karena")).toEqual([]);
  });

  it("con solo la arroba muestra las primeras", () => {
    expect(suggest("")).toHaveLength(4);
    expect(suggestMembers([...members, ...members], "")).toHaveLength(5);
  });

  it("no sugiere lo que ya está completo, salvo que haya otra opción", () => {
    expect(suggest("beto.anaya")).toEqual([]);
    expect(suggest("makarena.farkas")).toHaveLength(2);
  });
});

describe("completeMention", () => {
  it.each([
    ["@Mak|", "@makarena.farkas "],
    ["Hola @mak|, mira", "Hola @makarena.farkas, mira"],
    ["Hola @mak| mira", "Hola @makarena.farkas mira"],
    ["@ma|kare. Sigue", "@makarena.farkas. Sigue"],
    ["@|", "@makarena.farkas "],
  ])("%j -> %j", (marked, expected) => {
    const { text, caret } = at(marked);
    const mention = findMentionQuery(text, caret);
    if (!mention) throw new Error("Falta la mención");
    const { start, end, replacement } = completeMention(
      text,
      mention,
      "makarena.farkas",
    );

    expect(text.slice(0, start) + replacement + text.slice(end)).toBe(expected);
  });
});

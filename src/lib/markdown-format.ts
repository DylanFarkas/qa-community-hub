export type MarkdownFormat =
  | "bold"
  | "code"
  | "codeBlock"
  | "list"
  | "quote"
  | "table"
  | "link"
  | "mention";

/** Cambia por `text` lo que hay entre `start` y `end`, y selecciona una parte. */
export type TextEdit = {
  start: number;
  end: number;
  text: string;
  selection: [start: number, end: number];
};

const TABLE = "| Caso | Resultado |\n|---|---|\n| Dato | Valor |";

/** Qué cambiar en un texto para darle formato a lo que está seleccionado. */
export function formatMarkdown(
  format: MarkdownFormat,
  value: string,
  start: number,
  end: number,
): TextEdit {
  switch (format) {
    case "bold":
      return wrap(value, start, end, "**", "texto");
    case "code":
      return wrap(value, start, end, "`", "código");
    case "list":
      return prefixLines(value, start, end, "- ", "elemento");
    case "quote":
      return prefixLines(value, start, end, "> ", "cita");
    case "codeBlock": {
      const code = value.slice(start, end) || "código";
      return insertBlock(value, start, end, `\`\`\`\n${code}\n\`\`\``, code);
    }
    case "table":
      // Va después de lo seleccionado, para no borrarlo.
      return insertBlock(value, end, end, TABLE, "Caso");
    case "link": {
      const label = value.slice(start, end);
      const text = `[${label || "texto"}](https://)`;
      // Falta la dirección o, si no había nada seleccionado, el texto.
      return label
        ? edit(start, end, text, text.length - "https://)".length, "https://")
        : edit(start, end, text, 1, "texto");
    }
    case "mention": {
      // Pegada a una palabra parecería un correo.
      const text = /[\p{L}\p{N}@/.+-]$/u.test(value.slice(0, end)) ? " @" : "@";
      return edit(end, end, text, text.length, "");
    }
  }
}

/** `selected` es la parte del texto nuevo que queda seleccionada. */
function edit(
  start: number,
  end: number,
  text: string,
  selectedAt: number,
  selected: string,
): TextEdit {
  const from = start + selectedAt;
  return { start, end, text, selection: [from, from + selected.length] };
}

/** Pone o quita una marca a cada lado. */
function wrap(
  value: string,
  start: number,
  end: number,
  mark: string,
  sample: string,
): TextEdit {
  // Con espacios junto a la marca, Markdown no la reconoce.
  const selected = value.slice(start, end);
  const text = selected.trim();
  const from = text ? start + selected.indexOf(text) : start;
  const to = text ? from + text.length : end;

  const isWrapped =
    text !== "" &&
    value.slice(0, from).endsWith(mark) &&
    value.startsWith(mark, to);
  if (isWrapped) {
    return edit(from - mark.length, to + mark.length, text, 0, text);
  }
  const content = text || sample;
  return edit(from, to, mark + content + mark, mark.length, content);
}

/** Pone o quita una marca al comienzo de cada línea seleccionada. */
function prefixLines(
  value: string,
  start: number,
  end: number,
  prefix: string,
  sample: string,
): TextEdit {
  const from = value.lastIndexOf("\n", start - 1) + 1;
  const nextBreak = value.indexOf("\n", end);
  const to = nextBreak === -1 ? value.length : nextBreak;
  const lines = value.slice(from, to).split("\n");

  if (lines.length === 1 && !lines[0].trim()) {
    return edit(from, to, prefix + sample, prefix.length, sample);
  }
  const text = lines.every((line) => line.startsWith(prefix))
    ? lines.map((line) => line.slice(prefix.length)).join("\n")
    : lines.map((line) => prefix + line).join("\n");
  // En una sola línea se sigue escribiendo; varias quedan seleccionadas.
  return lines.length === 1
    ? edit(from, to, text, text.length, "")
    : edit(from, to, text, 0, text);
}

/** Separa un bloque de lo que tiene antes y después con una línea vacía. */
function insertBlock(
  value: string,
  start: number,
  end: number,
  block: string,
  selected: string,
): TextEdit {
  const before = missingBreaks(/\n*$/.exec(value.slice(0, start))![0], start);
  const after = missingBreaks(
    /^\n*/.exec(value.slice(end))![0],
    value.length - end,
  );
  return edit(
    start,
    end,
    before + block + after,
    before.length + block.indexOf(selected),
    selected,
  );
}

function missingBreaks(breaks: string, textLength: number): string {
  // Al comienzo o al final del texto no hace falta separar nada.
  if (breaks.length === textLength) return "";
  return "\n".repeat(Math.max(0, 2 - breaks.length));
}

import type { Heading, Nodes, Root } from "mdast";

/**
 * Complemento de remark. Ajusta los títulos a la página donde aparecen: el
 * primero queda en el nivel pedido y ninguno se salta niveles, aunque quien
 * escribió empezara con "###". Lo que escribió queda en data-depth, que
 * decide el tamaño.
 */
export function remarkHeadingLevels(firstLevel: number) {
  return (tree: Root) => {
    const open: number[] = [];
    for (const heading of headings(tree)) {
      while (open.length > 0 && open[open.length - 1] >= heading.depth) {
        open.pop();
      }
      open.push(heading.depth);
      heading.data = {
        ...heading.data,
        hName: `h${Math.min(firstLevel + open.length - 1, 6)}`,
        hProperties: { dataDepth: String(heading.depth) },
      };
    }
  };
}

function* headings(node: Nodes): Generator<Heading> {
  if (node.type === "heading") yield node;
  else if ("children" in node) {
    for (const child of node.children) yield* headings(child);
  }
}

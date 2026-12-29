import type { Nodes, PhrasingContent, Root } from "mdast";

// Un texto corto pero hostil puede tardar segundos en interpretarse o agotar
// la memoria: "- " repetido 9.999 veces tarda 15 segundos. Con estos límites,
// muy por encima de un uso normal, el peor caso conocido tarda medio segundo.
const NESTED_LINE = /^[ \t]*(?:(?:>|(?:[-+*]|\d{1,9}[.)])[ \t])[ \t]*){20}/m;
const LONG_RUN = /([*_~])\1{99}/;
const MAX_COUNTS: [RegExp, number][] = [
  [/[*_~]/g, 3000],
  [/\[/g, 1000],
  [/\n/g, 3000],
];
const MAX_DEPTH = 100;

export function isTooComplex(markdown: string): boolean {
  return (
    NESTED_LINE.test(markdown) ||
    LONG_RUN.test(markdown) ||
    MAX_COUNTS.some(
      ([pattern, max]) => (markdown.match(pattern)?.length ?? 0) > max,
    )
  );
}

/**
 * Complemento de remark. Rechaza los árboles demasiado profundos y convierte
 * las imágenes en enlaces: cargarlas revelaría a otro sitio quién lee.
 */
export function remarkSafeTree() {
  return (tree: Root) => {
    const pending: { node: Nodes; depth: number; insideLink: boolean }[] = [
      { node: tree, depth: 1, insideLink: false },
    ];

    for (let item = pending.pop(); item; item = pending.pop()) {
      const { node, depth } = item;
      if (depth > MAX_DEPTH) throw new Error("Markdown demasiado anidado");
      if (!("children" in node)) continue;

      const insideLink =
        item.insideLink ||
        node.type === "link" ||
        node.type === "linkReference";
      node.children = node.children.map((child) =>
        withoutImage(child, insideLink),
      ) as typeof node.children;
      for (const child of node.children) {
        pending.push({ node: child, depth: depth + 1, insideLink });
      }
    }
  };
}

function withoutImage(node: Nodes, insideLink: boolean): Nodes {
  if (node.type !== "image" && node.type !== "imageReference") return node;

  const children: PhrasingContent[] = [
    { type: "text", value: node.alt || "Ver imagen" },
  ];
  if (insideLink) return children[0];
  if (node.type === "image") return { type: "link", url: node.url, children };
  return {
    type: "linkReference",
    identifier: node.identifier,
    label: node.label,
    referenceType: node.referenceType,
    children,
  };
}

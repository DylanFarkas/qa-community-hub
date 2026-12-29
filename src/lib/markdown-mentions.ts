import type { Nodes, PhrasingContent, Root } from "mdast";

/** Dirección del perfil de ese usuario, o null si no existe. */
export type MentionPath = (username: string) => string | null;

// Reconoce lo mismo que private.mentioned_usernames, que es quien avisa.
const MENTION =
  /(?<![\p{L}\p{N}@/.+-])@([a-z0-9]+(?:\.[a-z0-9]+)*)(?![\p{L}\p{N}@]|[._/-][\p{L}\p{N}])/giu;

/**
 * Complemento de remark: convierte "@usuario" en un enlace a su perfil. El
 * código no cambia, porque no es texto, ni lo que ya es un enlace.
 */
export function remarkMentions(mentionPath: MentionPath) {
  return (tree: Root) => {
    const pending: Nodes[] = [tree];

    for (let node = pending.pop(); node; node = pending.pop()) {
      if (!("children" in node)) continue;
      if (node.type === "link" || node.type === "linkReference") continue;

      node.children = node.children.flatMap((child: Nodes): Nodes[] =>
        child.type === "text"
          ? linkMentions(child.value, mentionPath)
          : [child],
      ) as typeof node.children;
      pending.push(...node.children);
    }
  };
}

function linkMentions(text: string, mentionPath: MentionPath): Nodes[] {
  const nodes: PhrasingContent[] = [];
  let end = 0;

  for (const match of text.matchAll(MENTION)) {
    const url = mentionPath(match[1].toLowerCase());
    if (!url) continue;
    if (match.index > end) {
      nodes.push({ type: "text", value: text.slice(end, match.index) });
    }
    nodes.push({
      type: "link",
      url,
      children: [{ type: "text", value: match[0] }],
    });
    end = match.index + match[0].length;
  }
  if (end < text.length) nodes.push({ type: "text", value: text.slice(end) });
  return nodes;
}

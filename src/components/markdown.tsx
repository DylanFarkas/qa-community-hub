import type { ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import { remarkHeadingLevels } from "@/lib/markdown-headings";
import { isTooComplex, remarkSafeTree } from "@/lib/markdown-limits";
import { remarkMentions, type MentionPath } from "@/lib/markdown-mentions";

const EXTERNAL_LINK = /^([a-z][a-z0-9+.-]*:|\/\/)/i;

const components: Components = {
  a({ href, children, id }) {
    // Vacío cuando la dirección no era segura, como "javascript:".
    if (!href) return <>{children}</>;
    const external = EXTERNAL_LINK.test(href)
      ? { target: "_blank", rel: "noopener noreferrer nofollow" }
      : {};
    return (
      <a href={href} id={id} {...external}>
        {children}
      </a>
    );
  },
  // Se desplazan de lado, así que deben poder recibir el foco del teclado.
  pre({ children }) {
    return <pre tabIndex={0}>{children}</pre>;
  },
  table({ children }) {
    return (
      <div className="markdown-table" tabIndex={0}>
        <table>{children}</table>
      </div>
    );
  },
  input({ checked }) {
    return (
      <input
        type="checkbox"
        checked={checked}
        disabled
        readOnly
        aria-label={checked ? "Hecho" : "Pendiente"}
      />
    );
  },
};

const noMentions: MentionPath = () => null;

function render(
  text: string,
  idPrefix: string,
  headingLevel: number,
  mentionPath: MentionPath,
): ReactNode {
  if (isTooComplex(text)) return null;
  try {
    // Se llama como función, y no como componente, para atrapar sus errores.
    return ReactMarkdown({
      children: text,
      components,
      remarkPlugins: [
        remarkGfm,
        remarkBreaks,
        remarkSafeTree,
        [remarkHeadingLevels, headingLevel],
        [remarkMentions, mentionPath],
      ],
      remarkRehypeOptions: {
        clobberPrefix: `${idPrefix}-`,
        footnoteLabel: "Notas",
        footnoteLabelTagName: `h${headingLevel}`,
        footnoteBackLabel: "Volver al texto",
      },
    });
  } catch {
    return null;
  }
}

/**
 * Muestra el Markdown que escribió una persona. El HTML que contenga aparece
 * como texto. Si no se puede interpretar, se muestra tal como se escribió.
 */
export function Markdown({
  text,
  idPrefix,
  headingLevel = 2,
  mentionPath = noMentions,
}: {
  text: string;
  /** Distinto para cada texto de la página; evita que se repitan los id. */
  idPrefix: string;
  /** El de sus títulos principales: uno más que el título que lo contiene. */
  headingLevel?: number;
  /** Para enlazar las menciones; sin ella quedan como texto. */
  mentionPath?: MentionPath;
}) {
  return (
    <div className="markdown">
      {render(text, idPrefix, headingLevel, mentionPath) ?? (
        <p className="whitespace-pre-wrap">{text}</p>
      )}
    </div>
  );
}

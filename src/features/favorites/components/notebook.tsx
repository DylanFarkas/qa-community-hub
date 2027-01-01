import { CircleCheckIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Markdown } from "@/components/markdown";
import { AttachmentList } from "@/features/attachments/components/attachment-list";
import { LongContent } from "@/features/favorites/components/long-content";
import { NotebookEntry } from "@/features/favorites/components/notebook-entry";
import { RemovedFavoritesProvider } from "@/features/favorites/components/removed-favorites";
import { ThemeIndex } from "@/features/favorites/components/theme-index";
import { themeElementId } from "@/features/favorites/paths";
import type { Favorite, FavoritesPage } from "@/features/favorites/queries";
import { MemberAvatar } from "@/features/members/components/member-avatar";
import { MemberLink } from "@/features/members/components/member-link";
import { PostStatus } from "@/features/posts/components/post-meta";
import { PAPER_CLASS, PostSheet } from "@/features/posts/components/post-sheet";
import type { MentionPath } from "@/lib/markdown-mentions";
import { cn } from "@/lib/utils";

/** Una sola hoja, con el índice al lado cuando hay algo guardado. */
export function NotebookSheet({
  index,
  children,
}: {
  index?: ReactNode;
  children: ReactNode;
}) {
  return (
    <PostSheet
      as="section"
      className={cn(!index && "@4xl:grid-cols-[minmax(0,1fr)]")}
    >
      <header className={cn(PAPER_CLASS, "pt-6 @4xl:pt-10")}>
        <h1 className="text-2xl font-semibold tracking-tight @4xl:text-[2rem]/10 @4xl:tracking-[-0.015em]">
          Favoritos
        </h1>
        <p className="mt-1 text-muted-foreground">
          Lo que guardas, por tema. Solo tú lo ves
        </p>
      </header>
      {index}
      <div
        className={cn(PAPER_CLASS, "pb-28 md:pb-16 @4xl:col-start-1")}
      >
        {children}
      </div>
    </PostSheet>
  );
}

type NotebookProps = {
  favorites: FavoritesPage;
  page: number;
  now: Date;
  mentionPath: MentionPath;
  /** Enlaces a las demás páginas. */
  children: ReactNode;
};

/** Todo lo guardado, por tema y completo, para leerlo de corrido. */
export function Notebook({
  favorites: { index, sections },
  page,
  now,
  mentionPath,
  children,
}: NotebookProps) {
  return (
    <RemovedFavoritesProvider
      ids={sections.flatMap(({ favorites }) => favorites.map(({ id }) => id))}
    >
      <NotebookSheet index={<ThemeIndex index={index} page={page} />}>
        {sections.map(({ theme, favorites }) => {
          const id = themeElementId(theme.id);
          return (
            <section
              key={theme.id}
              id={id}
              data-theme-id={theme.id}
              tabIndex={-1}
              aria-labelledby={`${id}-title`}
              className="scroll-mt-6 pt-10 outline-none"
            >
              <h2
                id={`${id}-title`}
                className="border-b pb-3 text-sm font-medium text-muted-foreground"
              >
                {theme.name}
              </h2>
              <div className="divide-y divide-sidebar-border">
                {favorites.map((favorite) => (
                  <NotebookEntry
                    key={favorite.id}
                    id={favorite.id}
                    themeId={theme.id}
                    target={favorite.target}
                    title={favorite.title}
                    path={favorite.path}
                    canUndo={favorite.body !== null}
                  >
                    <EntryContent
                      favorite={favorite}
                      now={now}
                      mentionPath={mentionPath}
                    />
                  </NotebookEntry>
                ))}
              </div>
            </section>
          );
        })}
        {children}
      </NotebookSheet>
    </RemovedFavoritesProvider>
  );
}

function EntryContent({
  favorite: { id, body, attachments, author, isSolution, post },
  now,
  mentionPath,
}: {
  favorite: Favorite;
  now: Date;
  mentionPath: MentionPath;
}) {
  if (body === null) {
    return <p className="mt-1 text-muted-foreground">Respuesta eliminada</p>;
  }
  return (
    <>
      <div className="mt-2">
        <LongContent>
          <Markdown
            text={body}
            idPrefix={`favorite-${id}`}
            headingLevel={4}
            mentionPath={mentionPath}
          />
          <AttachmentList files={attachments} />
        </LongContent>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem]/5 text-muted-foreground">
        <MemberAvatar member={author} className="size-6 text-[0.625rem]" />
        <MemberLink member={author} />
        {isSolution ? (
          <span className="inline-flex items-center gap-1.5 text-status-solved">
            <CircleCheckIcon aria-hidden className="size-4 stroke-[1.75]" />
            Solución
          </span>
        ) : post ? (
          <PostStatus post={post} now={now} />
        ) : (
          <span>Respuesta</span>
        )}
      </div>
    </>
  );
}

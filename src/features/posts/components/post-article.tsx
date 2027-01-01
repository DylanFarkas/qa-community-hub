import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Markdown } from "@/components/markdown";
import { buttonVariants } from "@/components/ui/button";
import { AttachmentList } from "@/features/attachments/components/attachment-list";
import { HOME_PATH } from "@/features/auth/paths";
import { FavoriteButton } from "@/features/favorites/components/favorite-button";
import {
  PostDetails,
  type PostDetailsProps,
} from "@/features/posts/components/post-details";
import { PAPER_CLASS, PostSheet } from "@/features/posts/components/post-sheet";
import { RelatedPosts } from "@/features/posts/components/related-posts";
import { postPath } from "@/features/posts/paths";
import type { MentionPath } from "@/lib/markdown-mentions";
import { cn } from "@/lib/utils";

const TITLE_ID = "post-title";

/** Una publicación con su hilo; al lado, sus datos y lo que se puede hacer. */
export function PostArticle({
  mentionPath,
  children,
  ...details
}: PostDetailsProps & {
  mentionPath: MentionPath;
  /** El hilo. */
  children: ReactNode;
}) {
  const { post, isSaved, now } = details;

  return (
    <PostSheet aria-labelledby={TITLE_ID}>
      <header className={cn(PAPER_CLASS, "pt-3 @4xl:pt-5")}>
        <div className="-mx-2 flex items-center justify-between">
          <Link
            href={HOME_PATH}
            className={cn(
              buttonVariants({ variant: "ghost", size: "lg" }),
              "pr-3 pl-2 font-normal",
            )}
          >
            <ArrowLeftIcon aria-hidden className="text-muted-foreground" />
            <span>
              <span className="sr-only">Volver a </span>
              Publicaciones
            </span>
          </Link>
          {/* Con más espacio está con las demás acciones. */}
          <div className="@4xl:hidden">
            <FavoriteButton
              target={{ post_id: post.id }}
              isSaved={isSaved}
              size="icon-lg"
              describedBy={TITLE_ID}
            />
          </div>
        </div>
        <h1
          id={TITLE_ID}
          className="mt-4 mb-3 text-[1.4375rem]/[1.875rem] font-semibold tracking-[-0.01em] text-balance wrap-anywhere @2xl:text-[1.75rem]/9 @4xl:mt-7 @4xl:mb-5 @4xl:text-[2rem]/10 @4xl:tracking-[-0.015em]"
        >
          {post.title}
        </h1>
      </header>

      <PostDetails {...details} />

      <div
        className={cn(
          PAPER_CLASS,
          "pt-5 pb-28 md:pb-16 @4xl:col-start-1 @4xl:pt-0",
        )}
      >
        {post.original && (
          <p className="mb-5 rounded-xl bg-muted px-4 py-3 text-sm wrap-anywhere">
            Esta pregunta ya se había hecho:{" "}
            <Link
              href={postPath(post.original.id)}
              className="text-link underline underline-offset-3"
            >
              {post.original.title}
            </Link>
          </p>
        )}
        <Markdown
          text={post.body}
          idPrefix={`post-${post.id}`}
          mentionPath={mentionPath}
        />
        <AttachmentList files={post.attachments} />
        {children}
        <Suspense>
          <RelatedPosts
            postId={post.id}
            now={now}
            className="mt-10 border-t pt-6 @4xl:hidden"
          />
        </Suspense>
      </div>
    </PostSheet>
  );
}

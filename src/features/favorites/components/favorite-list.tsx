import Link from "next/link";
import { FavoriteButton } from "@/features/favorites/components/favorite-button";
import type { Favorite, SavedReply } from "@/features/favorites/queries";
import { MemberLink } from "@/features/members/components/member-link";
import { PostListItem } from "@/features/posts/components/post-list";
import { postPath } from "@/features/posts/paths";
import { messageElementId } from "@/features/replies/message-id";

export function FavoriteList({
  favorites,
  now,
}: {
  favorites: Favorite[];
  now: Date;
}) {
  return (
    <ul aria-label="Favoritos" className="divide-y border-y">
      {favorites.map(({ id, post, reply }) => (
        <li key={id} className="flex flex-col gap-2 py-4">
          {post ? (
            <PostListItem post={post} now={now} />
          ) : (
            <SavedReplyItem reply={reply} />
          )}
          <div className="-ml-2.5">
            <FavoriteButton
              target={post ? { post_id: post.id } : { reply_id: reply.id }}
              isSaved
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

const EXCERPT_LENGTH = 200;

function excerpt(text: string): string {
  const line = text.replace(/\s+/g, " ").trim();
  const characters = [...line];
  return characters.length > EXCERPT_LENGTH
    ? `${characters.slice(0, EXCERPT_LENGTH).join("")}…`
    : line;
}

function SavedReplyItem({ reply }: { reply: SavedReply }) {
  return (
    <>
      <p className="text-sm text-muted-foreground">
        Respuesta de <MemberLink member={reply.author} />
      </p>
      <h2 className="text-lg font-semibold break-words">
        <Link
          href={`${postPath(reply.post.id)}#${messageElementId(reply.id)}`}
          className="hover:text-primary"
        >
          {reply.post.title}
        </Link>
      </h2>
      {reply.body === null ? (
        <p className="text-sm text-muted-foreground italic">
          Respuesta eliminada.
        </p>
      ) : (
        <p className="break-words">{excerpt(reply.body)}</p>
      )}
    </>
  );
}

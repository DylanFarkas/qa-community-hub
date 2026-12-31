import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireActiveUser } from "@/features/auth/session";
import { MemberSheet } from "@/features/members/components/member-sheet";
import { getMember, getParticipation } from "@/features/members/queries";
import { PostSheetSkeleton } from "@/features/posts/components/post-sheet";

type Props = LayoutProps<"/members/[username]">;

/** La hoja sigue ahí al pasar de sus publicaciones a sus respuestas. */
export default function MemberLayout(props: Props) {
  return (
    <Suspense fallback={<PostSheetSkeleton />}>
      <MemberProfile {...props} />
    </Suspense>
  );
}

async function MemberProfile({ params, children }: Props) {
  const user = await requireActiveUser();
  const member = await getMember((await params).username);
  if (!member) notFound();

  const { solutions } = await getParticipation(member.id);
  const isOwn = member.id === user.id;
  return (
    <MemberSheet
      member={member}
      solutions={solutions}
      ownEmail={isOwn ? user.email : null}
      canModerate={!isOwn && user.role === "admin"}
    >
      {children}
    </MemberSheet>
  );
}

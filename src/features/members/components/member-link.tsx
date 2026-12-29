import Link from "next/link";
import { memberPath } from "@/features/members/paths";

/** Nombre de una persona, con enlace a su perfil. */
export function MemberLink({
  member,
}: {
  member: { username: string; fullName: string };
}) {
  return (
    <Link
      href={memberPath(member.username)}
      className="font-medium text-foreground underline-offset-3 hover:underline"
    >
      {member.fullName}
    </Link>
  );
}

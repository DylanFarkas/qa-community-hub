import { MemberAvatar } from "@/features/members/components/member-avatar";
import { getMember } from "@/features/members/queries";
import { LABEL_CLASS } from "@/features/navigation/components/row";

/** Fotografía, nombre y cargo de quien tiene la sesión. */
export async function AccountSummary({ username }: { username: string }) {
  const member = await getMember(username);
  return member && <AccountIdentity {...member} />;
}

type AccountIdentityProps = {
  fullName: string;
  jobTitle?: string | null;
  avatarPath?: string | null;
};

export function AccountIdentity({
  fullName,
  jobTitle,
  avatarPath = null,
}: AccountIdentityProps) {
  return (
    <>
      <MemberAvatar
        member={{ fullName, avatarPath }}
        className="size-8 border-0 bg-sidebar-accent text-xs"
      />
      <span className={`${LABEL_CLASS} text-sm/[18px]`}>
        <span className="block truncate font-medium text-sidebar-foreground">
          {fullName}
        </span>
        {jobTitle && (
          <span className="block truncate text-[13px] text-sidebar-muted">
            {jobTitle}
          </span>
        )}
      </span>
    </>
  );
}

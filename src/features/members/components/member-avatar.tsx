import { avatarUrl } from "@/features/members/paths";
import { cn } from "@/lib/utils";

type MemberAvatarProps = {
  member: { fullName: string; avatarPath: string | null };
  /** Tamaño, con clases de Tailwind. */
  className?: string;
};

/** Fotografía, o iniciales si no tiene. Va siempre junto al nombre. */
export function MemberAvatar({
  member: { fullName, avatarPath },
  className = "size-8 text-xs",
}: MemberAvatarProps) {
  const shape = cn("shrink-0 rounded-full border bg-muted", className);

  if (!avatarPath) {
    return (
      <span
        aria-hidden
        className={cn(
          shape,
          "inline-flex items-center justify-center font-medium text-foreground select-none",
        )}
      >
        {initials(fullName)}
      </span>
    );
  }
  return (
    // next/image la pediría sin la sesión, y no podría verla.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={avatarUrl(avatarPath)}
      alt=""
      className={cn(shape, "object-cover")}
    />
  );
}

/** "Ana María Pérez" -> "AM" */
function initials(fullName: string): string {
  return fullName
    .split(" ")
    .slice(0, 2)
    .map((word) => [...word][0]?.toLocaleUpperCase("es") ?? "")
    .join("");
}

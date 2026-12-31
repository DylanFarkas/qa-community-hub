import type { AccountSummary } from "@/features/accounts/queries";

/** Sin tildes ni mayúsculas: "Ríos" se encuentra al escribir "rios". */
function simplify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Las cuentas cuyo nombre, correo, usuario o cargo tiene cada palabra. */
export function searchAccounts(
  accounts: AccountSummary[],
  text: string,
): AccountSummary[] {
  const words = simplify(text).split(/\s+/).filter(Boolean);
  if (words.length === 0) return accounts;
  return accounts.filter(({ fullName, email, username, jobTitle }) => {
    const content = simplify(`${fullName} ${email} ${username} ${jobTitle ?? ""}`);
    return words.every((word) => content.includes(word));
  });
}

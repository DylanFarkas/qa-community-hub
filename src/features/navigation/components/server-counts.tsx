import { countPendingAccounts } from "@/features/accounts/queries";
import { Count } from "@/features/navigation/components/count";
import { getPendingQuestions } from "@/features/posts/queries";

/** Preguntas del equipo que esperan respuesta. */
export async function PendingCount() {
  const { count } = await getPendingQuestions();
  return <Count value={count} label="sin respuesta" />;
}

/** Sin correos, este contador es el aviso de que alguien se registró. */
export async function AccountsCount() {
  const count = await countPendingAccounts();
  return <Count value={count} label="por aprobar" />;
}

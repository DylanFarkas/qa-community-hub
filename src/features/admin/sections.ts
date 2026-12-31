import { ACCOUNTS_PATH } from "@/features/accounts/paths";
import { ACTIVITY_PATH } from "@/features/activity/paths";
import { CATEGORIES_PATH } from "@/features/categories/paths";
import { MODERATION_PATH } from "@/features/moderation/paths";

/** Secciones de la administración, en el orden en que se muestran. */
export const ADMIN_SECTIONS = [
  { href: ACCOUNTS_PATH, label: "Cuentas" },
  { href: CATEGORIES_PATH, label: "Categorías" },
  { href: MODERATION_PATH, label: "Moderación" },
  { href: ACTIVITY_PATH, label: "Actividad" },
];

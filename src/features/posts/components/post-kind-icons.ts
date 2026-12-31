import { CircleDashedIcon, LightbulbIcon, type LucideIcon } from "lucide-react";
import type { PostKind } from "@/features/posts/schemas";

export const POST_KIND_ICONS: Record<PostKind, LucideIcon> = {
  question: CircleDashedIcon,
  contribution: LightbulbIcon,
};

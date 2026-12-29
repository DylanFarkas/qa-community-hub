import { signUpSchema } from "@/features/auth/schemas";
import { profileSchema } from "@/features/members/schemas";
import { z } from "@/lib/zod";

export const newAccountSchema = signUpSchema.pick({
  fullName: true,
  email: true,
});

export const accountSchema = z.object({
  fullName: signUpSchema.shape.fullName,
  jobTitle: profileSchema.shape.jobTitle,
  role: z.enum(["member", "admin"]),
});

export type NewAccountValues = z.input<typeof newAccountSchema>;
export type AccountValues = z.input<typeof accountSchema>;

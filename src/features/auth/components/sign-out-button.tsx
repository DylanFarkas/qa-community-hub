import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { SIGN_OUT_PATH } from "@/features/auth/paths";

export function SignOutButton(
  props: Pick<ComponentProps<typeof Button>, "variant" | "size" | "className">,
) {
  return (
    <form action={SIGN_OUT_PATH} method="post">
      <Button type="submit" {...props}>
        Cerrar sesión
      </Button>
    </form>
  );
}

import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";

export function SignOutButton(
  props: Pick<ComponentProps<typeof Button>, "variant" | "size" | "className">,
) {
  return (
    <form action="/salir" method="post">
      <Button type="submit" {...props}>
        Cerrar sesión
      </Button>
    </form>
  );
}

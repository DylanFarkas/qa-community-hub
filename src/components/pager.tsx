import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PageLink = { href: string; label: string };

type PagerProps = {
  /** Vuelve a la primera página; null si es la actual. */
  first: PageLink | null;
  /** Null si no hay más. */
  next: PageLink | null;
};

/** Enlaces para pasar de página en una lista. */
export function Pager({ first, next }: PagerProps) {
  const links = [first, next].filter((link) => link !== null);
  if (links.length === 0) return null;
  return (
    <nav aria-label="Páginas" className="flex flex-wrap justify-center gap-2">
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "px-3.5",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

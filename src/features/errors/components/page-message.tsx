import type { ComponentProps, ReactNode } from "react";
import { MosaicArt } from "@/features/errors/components/mosaic-art";
import { PostSheet } from "@/features/posts/components/post-sheet";

type PageMessageProps = {
  drawing: ComponentProps<typeof MosaicArt>["drawing"];
  title: string;
  description: string;
  /** Lo que se puede hacer. */
  children: ReactNode;
};

/** Ocupa el lugar de una página que no se puede mostrar. */
export function PageMessage({
  drawing,
  title,
  description,
  children,
}: PageMessageProps) {
  return (
    <PostSheet as="section" className="flex flex-col justify-center">
      <div className="mx-auto w-full max-w-130 px-6 pt-12 pb-28 md:pb-24">
        <MosaicArt
          drawing={drawing}
          className="mb-10 h-auto w-full overflow-visible"
        />
        <h1 className="text-[1.625rem]/[2.125rem] font-semibold tracking-[-0.01em] text-balance">
          {title}
        </h1>
        <p className="mt-2 max-w-105 text-[0.9375rem]/6 text-pretty text-muted-foreground">
          {description}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">{children}</div>
      </div>
    </PostSheet>
  );
}

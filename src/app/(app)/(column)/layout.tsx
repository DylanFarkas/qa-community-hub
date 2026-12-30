/** Páginas en una columna centrada. La de cada publicación usa todo el ancho. */
export default function ColumnLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto max-w-4xl px-4 pt-8 pb-28 md:px-8 md:pb-12">
      {children}
    </div>
  );
}

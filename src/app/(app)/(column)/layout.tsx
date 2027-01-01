/** Las listas de publicaciones. La de cada publicación usa todo el ancho. */
export default function ColumnLayout({ children }: LayoutProps<"/">) {
  return (
    // Lo de adentro se acomoda al ancho que deja el menú (@…/page).
    <div className="@container/page">
      <div className="mx-auto max-w-[68.75rem] px-4 pt-8 pb-28 md:px-8 md:pb-12">
        {children}
      </div>
    </div>
  );
}

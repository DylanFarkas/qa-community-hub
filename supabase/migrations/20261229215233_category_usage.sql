-- Cuántas publicaciones tiene cada categoría. La API no puede contarlas por su
-- cuenta: exigiría permiso sobre toda la tabla, y se concede por columnas.
create function public.category_usage()
returns table (category_id bigint, posts bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select p.category_id, count(*) from public.posts p group by p.category_id;
$$;

revoke all on function public.category_usage() from public, anon, service_role;
grant execute on function public.category_usage() to authenticated;

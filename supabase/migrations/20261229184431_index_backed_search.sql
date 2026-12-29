-- Con las reglas de acceso por fila, Postgres no puede usar el índice de
-- búsqueda: el operador @@ no está marcado como seguro frente a filtraciones y
-- se evalúa fila por fila. Esta función aplica la misma regla, una sola vez.
-- Si la lectura de posts cambia de regla, hay que cambiarla también aquí.
create function private.search_posts(p_query text)
returns setof public.posts
language sql
stable
security definer
set search_path = ''
as $$
  select p.* from public.posts p
  where (select private.is_active())
    and p.search @@ private.search_query(p_query);
$$;

create or replace function public.search_posts(query text)
returns setof public.posts
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.search_posts(query);
$$;

create function private.related_posts(p_post_id bigint)
returns setof public.posts
language sql
stable
security definer
set search_path = ''
as $$
  with shared as (
    select other.post_id, count(*) as tags
    from public.post_tags own
    join public.post_tags other on other.tag_id = own.tag_id
    where own.post_id = p_post_id and other.post_id <> p_post_id
    group by other.post_id
  ),
  same_category as (
    select p.id
    from public.posts p
    where p.category_id = (select category_id from public.posts where id = p_post_id)
      and p.id <> p_post_id
    order by p.created_at desc, p.id desc
    limit 5
  )
  select p.*
  from public.posts p
  left join shared on shared.post_id = p.id
  where (select private.is_active())
    and p.id in (select s.post_id from shared s union select c.id from same_category c)
  -- Una etiqueta en común dice más que la categoría.
  order by
    coalesce(shared.tags, 0) desc,
    (p.category_id = (select category_id from public.posts where id = p_post_id)) desc,
    p.created_at desc,
    p.id desc
  limit 5;
$$;

create or replace function public.related_posts(post_id bigint)
returns setof public.posts
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.related_posts(post_id);
$$;

revoke select (search, updated_at) on public.posts from authenticated;
revoke all on function private.search_posts(text), private.related_posts(bigint)
  from public, anon, service_role;
grant execute on function private.search_posts(text), private.related_posts(bigint)
  to authenticated;
revoke execute on function private.search_text(text), private.search_query(text)
  from authenticated;

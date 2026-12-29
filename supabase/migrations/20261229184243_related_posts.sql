-- Publicaciones relacionadas (RF-025): comparten etiquetas o la categoría.
create function public.related_posts(post_id bigint)
returns setof public.posts
language sql
stable
security invoker
set search_path = ''
as $$
  with shared as (
    select other.post_id, count(*) as tags
    from public.post_tags own
    join public.post_tags other on other.tag_id = own.tag_id
    where own.post_id = $1 and other.post_id <> $1
    group by other.post_id
  ),
  same_category as (
    select p.id
    from public.posts p
    where p.category_id = (select category_id from public.posts where id = $1)
      and p.id <> $1
    order by p.created_at desc, p.id desc
    limit 5
  )
  select p.*
  from public.posts p
  left join shared on shared.post_id = p.id
  where p.id in (select s.post_id from shared s union select c.id from same_category c)
  -- Una etiqueta en común dice más que la categoría.
  order by
    coalesce(shared.tags, 0) desc,
    (p.category_id = (select category_id from public.posts where id = $1)) desc,
    p.created_at desc,
    p.id desc
  limit 5;
$$;

revoke all on function public.related_posts(bigint) from public, anon, service_role;
grant execute on function public.related_posts(bigint) to authenticated;

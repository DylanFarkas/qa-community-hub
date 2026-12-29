-- Panel de actividad e indicadores (RF-033 y sección 11). Son totales: de los
-- favoritos, que son privados, solo se sabe cuántos hay.

create function private.activity_summary()
returns table (
  posts bigint,
  questions bigint,
  pending_questions bigint,
  solved_questions bigint,
  duplicate_questions bigint,
  answers bigint,
  comments bigint,
  favorites bigint,
  -- Promedio hasta la primera respuesta de otra persona.
  first_answer_seconds double precision,
  active_members bigint,
  -- De las cuentas activas, cuántas han publicado, respondido o comentado.
  participating_members bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();

  return query
    select
      p.posts, p.questions, p.pending, p.solved, p.duplicates,
      r.answers, r.comments,
      (select count(*) from public.favorites),
      p.first_answer_seconds,
      m.active, m.participating
    from (
      select
        count(*) as posts,
        count(*) filter (where kind = 'question') as questions,
        count(*) filter (where status = 'pending') as pending,
        count(*) filter (where status = 'solved') as solved,
        count(*) filter (where duplicate_of is not null) as duplicates,
        avg(extract(epoch from first_answered_at - created_at))
          filter (where kind = 'question')::double precision
          as first_answer_seconds
      from public.posts
    ) as p
    cross join (
      select
        count(*) filter (where parent_id is null) as answers,
        count(*) filter (where parent_id is not null) as comments
      from public.replies
      where deleted_at is null
    ) as r
    cross join (
      select
        count(*) as active,
        count(*) filter (
          where exists (
            select 1 from public.posts where author_id = profiles.id
          )
          or exists (
            select 1 from public.replies
            where author_id = profiles.id and deleted_at is null
          )
        ) as participating
      from public.profiles
      where status = 'active'
    ) as m;
end;
$$;

-- Las cinco personas con más participación.
create function private.top_members()
returns table (username text, full_name text, posts bigint, messages bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();

  return query
    select pr.username, pr.full_name,
      coalesce(p.total, 0), coalesce(r.total, 0)
    from public.profiles pr
    left join (
      select author_id, count(*) as total from public.posts group by author_id
    ) as p on p.author_id = pr.id
    left join (
      select author_id, count(*) as total from public.replies
      where deleted_at is null group by author_id
    ) as r on r.author_id = pr.id
    where coalesce(p.total, r.total) is not null
    order by coalesce(p.total, 0) + coalesce(r.total, 0) desc, pr.full_name, pr.id
    limit 5;
end;
$$;

-- Las cinco categorías con más actividad.
create function private.top_categories()
returns table (name text, posts bigint, messages bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();

  return query
    select c.name, count(*), coalesce(sum(r.total), 0)::bigint
    from public.posts p
    join public.categories c on c.id = p.category_id
    left join (
      select post_id, count(*) as total from public.replies
      where deleted_at is null group by post_id
    ) as r on r.post_id = p.id
    group by c.id
    order by count(*) + coalesce(sum(r.total), 0) desc, c.position, c.name
    limit 5;
end;
$$;

create function public.activity_summary()
returns table (
  posts bigint,
  questions bigint,
  pending_questions bigint,
  solved_questions bigint,
  duplicate_questions bigint,
  answers bigint,
  comments bigint,
  favorites bigint,
  first_answer_seconds double precision,
  active_members bigint,
  participating_members bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.activity_summary();
$$;

create function public.top_members()
returns table (username text, full_name text, posts bigint, messages bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.top_members();
$$;

create function public.top_categories()
returns table (name text, posts bigint, messages bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.top_categories();
$$;

revoke all on function
  private.activity_summary(), private.top_members(), private.top_categories(),
  public.activity_summary(), public.top_members(), public.top_categories()
from public, anon, service_role;
grant execute on function
  private.activity_summary(), private.top_members(), private.top_categories(),
  public.activity_summary(), public.top_members(), public.top_categories()
to authenticated;

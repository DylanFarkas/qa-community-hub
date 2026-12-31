-- Preguntas de las últimas 12 semanas, de lunes a domingo en Colombia, según en
-- qué van hoy. Las semanas sin preguntas también salen, en cero.
create function private.questions_by_week()
returns table (
  week date,
  solved bigint,
  in_conversation bigint,
  pending bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  this_week constant timestamp :=
    date_trunc('week', now() at time zone 'America/Bogota');
begin
  perform private.assert_admin();

  return query
    select
      w.starts_at::date,
      count(*) filter (where p.status = 'solved'),
      count(*) filter (where p.status = 'in_conversation'),
      count(*) filter (where p.status = 'pending')
    from generate_series(
      this_week - interval '11 weeks', this_week, interval '1 week'
    ) as w (starts_at)
    left join public.posts p
      on p.kind = 'question'
      and p.created_at >= w.starts_at at time zone 'America/Bogota'
      and p.created_at
        < (w.starts_at + interval '1 week') at time zone 'America/Bogota'
    group by w.starts_at
    order by w.starts_at;
end;
$$;

create function public.questions_by_week()
returns table (
  week date,
  solved bigint,
  in_conversation bigint,
  pending bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.questions_by_week();
$$;

revoke all on function
  private.questions_by_week(), public.questions_by_week()
from public, anon, service_role;
grant execute on function
  private.questions_by_week(), public.questions_by_week()
to authenticated;

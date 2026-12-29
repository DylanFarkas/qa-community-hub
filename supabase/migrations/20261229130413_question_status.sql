-- Estado de las preguntas y solución aceptada (RF-011, RF-012, RF-014, RF-015).

create type public.post_status as enum ('pending', 'in_conversation', 'solved');

alter table public.posts
  -- Primera respuesta vigente de otra persona. Los comentarios no cuentan.
  add column first_answered_at timestamptz,
  add column solution_id bigint,
  add constraint posts_solution_only_in_questions
    check (solution_id is null or kind = 'question'),
  -- La solución es de la misma publicación.
  add constraint posts_solution_fkey foreign key (solution_id, id)
    references public.replies (id, post_id) on delete set null (solution_id);

-- Calculado: nadie puede escribirlo ni dejarlo desactualizado. Un aporte no
-- tiene estado.
alter table public.posts
  add column status public.post_status generated always as (
    case
      when kind <> 'question' then null
      when solution_id is not null then 'solved'::public.post_status
      when first_answered_at is not null then 'in_conversation'::public.post_status
      else 'pending'::public.post_status
    end
  ) stored;

create index posts_solution_idx on public.posts (solution_id, id)
  where solution_id is not null;
-- Preguntas pendientes, por antigüedad.
create index posts_pending_idx on public.posts (created_at, id)
  where status = 'pending';

grant select (status, solution_id, first_answered_at) on public.posts to authenticated;

create function private.refresh_post_progress()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_id constant bigint := coalesce(new.post_id, old.post_id);
  first_answer timestamptz;
  valid_solution_id bigint;
begin
  -- Un solo cambio a la vez por publicación; así cada uno ve el anterior.
  perform 1 from public.posts where id = target_id for no key update;

  select min(r.created_at) into first_answer
  from public.replies r
  join public.posts p on p.id = r.post_id
  where r.post_id = target_id
    and r.parent_id is null
    and r.deleted_at is null
    and r.author_id <> p.author_id;

  -- Una solución eliminada deja de serlo.
  select r.id into valid_solution_id
  from public.posts p
  join public.replies r on r.id = p.solution_id and r.deleted_at is null
  where p.id = target_id;

  update public.posts
  set first_answered_at = first_answer, solution_id = valid_solution_id
  where id = target_id
    and (first_answered_at, solution_id)
      is distinct from (first_answer, valid_solution_id);
  return null;
end;
$$;

create trigger refresh_post_progress_on_insert
  after insert on public.replies
  for each row when (new.parent_id is null)
  execute function private.refresh_post_progress();

create trigger refresh_post_progress_on_delete_notice
  after update of deleted_at on public.replies
  for each row when (new.parent_id is null)
  execute function private.refresh_post_progress();

create trigger refresh_post_progress_on_delete
  after delete on public.replies
  for each row when (old.parent_id is null)
  execute function private.refresh_post_progress();

update public.posts p
set first_answered_at = (
  select min(r.created_at)
  from public.replies r
  where r.post_id = p.id
    and r.parent_id is null
    and r.deleted_at is null
    and r.author_id <> p.author_id
);

-- Todas las funciones que cambian un hilo bloquean primero la publicación, y
-- con el mismo tipo de bloqueo, para que dos a la vez no se traben entre sí.
create or replace function private.create_reply(
  p_post_id bigint,
  p_body text,
  p_parent_id bigint
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id bigint;
begin
  perform private.assert_active();

  perform 1 from public.posts where id = p_post_id for no key update;
  if not found then
    raise no_data_found using message = 'La publicación no existe';
  end if;

  if p_parent_id is not null then
    perform 1 from public.replies
    where id = p_parent_id and post_id = p_post_id and deleted_at is null;
    if not found then
      raise no_data_found using message = 'El mensaje no existe';
    end if;
  end if;

  insert into public.replies (post_id, parent_id, author_id, body)
  values (p_post_id, p_parent_id, (select auth.uid()), coalesce(p_body, ''))
  returning id into new_id;
  return new_id;
end;
$$;

create or replace function private.delete_reply(p_reply_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_active();

  perform 1 from public.posts
  where id = (select post_id from public.replies where id = p_reply_id)
  for no key update;

  update public.replies
  set body = null, deleted_at = now()
  where id = p_reply_id
    and author_id = (select auth.uid())
    and deleted_at is null;
  if not found then
    raise no_data_found using message = 'El mensaje no existe o no es tuyo';
  end if;
end;
$$;

-- Marca, cambia o, sin respuesta, retira la solución.
create function private.set_solution(p_post_id bigint, p_reply_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_active();

  perform 1 from public.posts
  where id = p_post_id
    and author_id = (select auth.uid())
    and kind = 'question'
  for no key update;
  if not found then
    raise no_data_found using message = 'La pregunta no existe o no es tuya';
  end if;

  if p_reply_id is not null then
    perform 1 from public.replies
    where id = p_reply_id
      and post_id = p_post_id
      and parent_id is null
      and deleted_at is null;
    if not found then
      raise no_data_found using message = 'La respuesta no existe';
    end if;
  end if;

  update public.posts
  set solution_id = p_reply_id
  where id = p_post_id and solution_id is distinct from p_reply_id;
end;
$$;

create function public.set_solution(post_id bigint, reply_id bigint default null)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.set_solution(post_id, reply_id);
$$;

revoke all on function
  private.refresh_post_progress(),
  private.set_solution(bigint, bigint),
  public.set_solution(bigint, bigint)
from public, anon, service_role;

grant execute on function
  private.set_solution(bigint, bigint),
  public.set_solution(bigint, bigint)
to authenticated;

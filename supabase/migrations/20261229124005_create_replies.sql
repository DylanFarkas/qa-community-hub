-- Respuestas y comentarios (RF-008, RF-009, RF-010, RF-013, RNF-007).

create table public.replies (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts (id) on delete restrict,
  -- Vacío: respuesta a la publicación. Con valor: comentario a otro mensaje.
  parent_id bigint,
  author_id uuid not null references public.profiles (id) on delete restrict,
  -- Vacío solo cuando se eliminó; el mensaje queda como aviso en el hilo.
  body text
    constraint replies_body_length
      check (body ~ '\S' and char_length(body) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  constraint replies_deleted_without_body
    check ((deleted_at is null) = (body is not null)),
  -- Un mensaje solo responde a otro anterior: no puede haber ciclos.
  constraint replies_parent_is_older check (parent_id < id),
  constraint replies_id_post_key unique (id, post_id),
  -- El comentario y el mensaje al que responde son de la misma publicación.
  constraint replies_parent_fkey foreign key (parent_id, post_id)
    references public.replies (id, post_id)
);

comment on column public.replies.body is
  'Markdown escrito por el autor. Se debe mostrar sin interpretar HTML.';

-- Hilo de una publicación, comentarios de un mensaje y mensajes de una persona.
create index replies_post_idx on public.replies (post_id, id);
create index replies_parent_idx on public.replies (parent_id, post_id);
create index replies_author_idx on public.replies (author_id, created_at desc, id desc);

create trigger set_updated_at
  before update on public.replies
  for each row execute function private.set_updated_at();

-- Lectura: solo cuentas activas. Escritura: solo con las funciones de abajo.
alter table public.replies enable row level security;
revoke all on public.replies from anon, authenticated;
grant select (
  id, post_id, parent_id, author_id, body, created_at, edited_at, deleted_at
) on public.replies to authenticated;

create policy "Read replies if active" on public.replies
  for select to authenticated using ((select private.is_active()));

-- El servidor, con la clave secreta, borra los datos de las pruebas.
grant select, delete on public.replies to service_role;

create function private.create_reply(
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

  -- El bloqueo impide que se elimine la publicación mientras se responde.
  perform 1 from public.posts where id = p_post_id for key share;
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

create function private.update_reply(p_reply_id bigint, p_body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_body text;
begin
  perform private.assert_active();

  select body into current_body
  from public.replies
  where id = p_reply_id
    and author_id = (select auth.uid())
    and deleted_at is null
  for update;
  if not found then
    raise no_data_found using message = 'El mensaje no existe o no es tuyo';
  end if;

  -- Guardar sin cambios no lo marca como editado.
  if p_body is distinct from current_body then
    update public.replies
    set body = coalesce(p_body, ''), edited_at = now()
    where id = p_reply_id;
  end if;
end;
$$;

-- Borra el texto y deja el aviso, para no romper la conversación.
create function private.delete_reply(p_reply_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_active();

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

-- El autor no puede eliminar una publicación que ya tiene respuestas. Si solo
-- quedan avisos de mensajes eliminados, no hay conocimiento que perder.
create or replace function private.delete_post(p_post_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_active();

  -- El bloqueo impide que alguien responda mientras se elimina.
  perform 1 from public.posts
  where id = p_post_id and author_id = (select auth.uid())
  for update;
  if not found then
    raise no_data_found using message = 'La publicación no existe o no es tuya';
  end if;

  if exists (
    select 1 from public.replies
    where post_id = p_post_id and deleted_at is null
  ) then
    raise exception 'La publicación tiene respuestas';
  end if;

  delete from public.replies where post_id = p_post_id;
  delete from public.posts where id = p_post_id;
end;
$$;

create function public.create_reply(
  post_id bigint,
  body text,
  parent_id bigint default null
)
returns bigint
language sql
security invoker
set search_path = ''
as $$
  select private.create_reply(post_id, body, parent_id);
$$;

create function public.update_reply(reply_id bigint, body text)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.update_reply(reply_id, body);
$$;

create function public.delete_reply(reply_id bigint)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.delete_reply(reply_id);
$$;

revoke all on function
  private.create_reply(bigint, text, bigint),
  private.update_reply(bigint, text),
  private.delete_reply(bigint),
  public.create_reply(bigint, text, bigint),
  public.update_reply(bigint, text),
  public.delete_reply(bigint)
from public, anon, service_role;

grant execute on function
  private.create_reply(bigint, text, bigint),
  private.update_reply(bigint, text),
  private.delete_reply(bigint),
  public.create_reply(bigint, text, bigint),
  public.update_reply(bigint, text),
  public.delete_reply(bigint)
to authenticated;

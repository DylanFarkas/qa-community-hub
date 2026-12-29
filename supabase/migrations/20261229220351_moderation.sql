-- Moderación (RF-032): un administrador retira contenido e indica el motivo.
-- Se borra de verdad, porque puede tener datos que no debían publicarse. Aquí
-- queda constancia de qué se retiró y por qué, sin copiar el contenido.

create type public.moderation_target as enum ('post', 'answer', 'comment', 'photo');

create table public.moderation_actions (
  id bigint generated always as identity primary key,
  target public.moderation_target not null,
  -- De quién era lo que se retiró.
  author_id uuid not null references public.profiles (id) on delete cascade,
  moderator_id uuid references public.profiles (id) on delete set null,
  -- Dónde estaba el mensaje. Vacío si se retiró la publicación.
  post_id bigint references public.posts (id) on delete set null,
  -- Cuándo se había publicado, para que su autor la reconozca.
  published_at timestamptz,
  reason text not null
    constraint moderation_actions_reason_length
      check (
        reason = btrim(reason, E' \n\r\t')
        and char_length(reason) between 5 and 500
      ),
  created_at timestamptz not null default now()
);

create index moderation_actions_author_idx on public.moderation_actions (author_id);
create index moderation_actions_moderator_idx on public.moderation_actions (moderator_id);
create index moderation_actions_post_idx on public.moderation_actions (post_id);

alter table public.moderation_actions enable row level security;
revoke all on public.moderation_actions from anon, authenticated;
grant select on public.moderation_actions to authenticated;

create policy "Read moderation of own content, or all if admin"
  on public.moderation_actions
  for select to authenticated
  using (
    (author_id = (select auth.uid()) and (select private.is_active()))
    or (select private.is_admin())
  );

-- El aviso del hilo dice si el mensaje lo retiró un administrador.
alter table public.replies
  add column is_moderated boolean not null default false,
  add constraint replies_moderated_is_deleted
    check (not is_moderated or deleted_at is not null);
grant select (is_moderated) on public.replies to authenticated;

-- El autor recibe el motivo como aviso. Agregar un valor a un tipo no permite
-- usarlo en la misma migración, así que se reemplaza el tipo.
alter table public.notifications
  drop constraint notifications_only_mentions_in_posts,
  drop constraint notifications_source_key;
alter type public.notification_kind rename to notification_kind_old;
create type public.notification_kind as enum
  ('answer', 'comment', 'mention', 'moderation');
alter table public.notifications
  alter column kind type public.notification_kind
    using kind::text::public.notification_kind,
  -- Lo que se retiró puede ser la publicación.
  alter column post_id drop not null,
  add column moderation_id bigint
    references public.moderation_actions (id) on delete cascade;
drop type public.notification_kind_old;
alter table public.notifications
  add constraint notifications_source_by_kind
    check (
      case kind
        when 'moderation' then
          moderation_id is not null and num_nonnulls(post_id, reply_id) = 0
        else
          moderation_id is null and post_id is not null
          and (reply_id is not null or kind = 'mention')
      end
    ),
  add constraint notifications_source_key
    unique nulls not distinct (post_id, reply_id, moderation_id, user_id);
create index notifications_moderation_idx on public.notifications (moderation_id);

-- Deja constancia y avisa al autor, aunque su cuenta esté desactivada: lo verá
-- si vuelve a entrar.
create function private.record_moderation(
  p_target public.moderation_target,
  p_author_id uuid,
  p_post_id bigint,
  p_published_at timestamptz,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id bigint;
begin
  insert into public.moderation_actions
    (target, author_id, moderator_id, post_id, published_at, reason)
  values (
    p_target, p_author_id, (select auth.uid()), p_post_id, p_published_at,
    btrim(p_reason, E' \n\r\t')
  )
  returning id into new_id;

  if p_author_id <> (select auth.uid()) then
    insert into public.notifications (user_id, kind, moderation_id)
    values (p_author_id, 'moderation', new_id);
  end if;
end;
$$;

-- Borra la publicación con todo su hilo.
create function private.moderate_post(p_post_id bigint, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  post record;
begin
  perform private.assert_admin();

  select author_id, created_at into post
  from public.posts where id = p_post_id for update;
  if not found then
    raise no_data_found using message = 'La publicación no existe';
  end if;

  perform private.record_moderation(
    'post', post.author_id, null, post.created_at, p_reason);
  delete from public.replies where post_id = p_post_id;
  delete from public.posts where id = p_post_id;
end;
$$;

-- Borra el texto y los archivos, y deja el aviso en el hilo.
create function private.moderate_reply(p_reply_id bigint, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  reply record;
begin
  perform private.assert_admin();

  perform 1 from public.posts
  where id = (select post_id from public.replies where id = p_reply_id)
  for no key update;

  update public.replies
  set body = null, deleted_at = now(), is_moderated = true
  where id = p_reply_id and deleted_at is null
  returning author_id, post_id, parent_id, created_at into reply;
  if not found then
    raise no_data_found using message = 'El mensaje no existe';
  end if;

  delete from public.attachments where reply_id = p_reply_id;
  perform private.record_moderation(
    case when reply.parent_id is null then 'answer' else 'comment' end
      ::public.moderation_target,
    reply.author_id, reply.post_id, reply.created_at, p_reason);
end;
$$;

create function private.moderate_avatar(p_account_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed_path text;
begin
  perform private.assert_admin();

  select avatar_path into removed_path
  from public.profiles where id = p_account_id for no key update;
  if removed_path is null then
    raise no_data_found using message = 'La persona no tiene fotografía';
  end if;

  update public.profiles set avatar_path = null where id = p_account_id;
  insert into private.discarded_files (path) values (removed_path)
  on conflict (path) do nothing;
  perform private.record_moderation(
    'photo', p_account_id, null, null, p_reason);
end;
$$;

create function public.moderate_post(post_id bigint, reason text)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.moderate_post(post_id, reason);
$$;

create function public.moderate_reply(reply_id bigint, reason text)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.moderate_reply(reply_id, reason);
$$;

create function public.moderate_avatar(account_id uuid, reason text)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.moderate_avatar(account_id, reason);
$$;

revoke all on function
  private.record_moderation(public.moderation_target, uuid, bigint, timestamptz, text),
  private.moderate_post(bigint, text),
  private.moderate_reply(bigint, text),
  private.moderate_avatar(uuid, text),
  public.moderate_post(bigint, text),
  public.moderate_reply(bigint, text),
  public.moderate_avatar(uuid, text)
from public, anon, authenticated, service_role;

grant execute on function
  private.moderate_post(bigint, text),
  private.moderate_reply(bigint, text),
  private.moderate_avatar(uuid, text),
  public.moderate_post(bigint, text),
  public.moderate_reply(bigint, text),
  public.moderate_avatar(uuid, text)
to authenticated;

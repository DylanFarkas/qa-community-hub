-- Avisos por respuestas y comentarios (RF-026, RF-027).

create type public.notification_kind as enum ('answer', 'comment', 'mention');

-- Quién lo causó y qué escribió se leen del mensaje, sin copiarlos aquí.
create table public.notifications (
  id bigint generated always as identity primary key,
  -- Quien recibe el aviso.
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.notification_kind not null,
  post_id bigint not null references public.posts (id) on delete cascade,
  -- Vacío: el aviso viene del texto de la publicación.
  reply_id bigint,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint notifications_reply_fkey foreign key (reply_id, post_id)
    references public.replies (id, post_id) on delete cascade,
  constraint notifications_only_mentions_in_posts
    check (reply_id is not null or kind = 'mention'),
  -- Un solo aviso por persona y mensaje, aunque haya varios motivos.
  constraint notifications_source_key
    unique nulls not distinct (post_id, reply_id, user_id)
);

create index notifications_user_idx on public.notifications (user_id, id desc);
create index notifications_unread_idx on public.notifications (user_id)
  where read_at is null;
create index notifications_reply_idx on public.notifications (reply_id, post_id);

alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;

-- Son privados: ni un administrador ve los de otra persona.
create policy "Read own notifications if active" on public.notifications
  for select to authenticated
  using (user_id = (select auth.uid()) and (select private.is_active()));

-- Una respuesta avisa a quien publicó; un comentario, a quien escribió el
-- mensaje comentado.
create function private.notify_reply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recipient_id uuid;
begin
  if new.parent_id is null then
    select author_id into recipient_id from public.posts where id = new.post_id;
  else
    select author_id into recipient_id from public.replies where id = new.parent_id;
  end if;

  insert into public.notifications (user_id, kind, post_id, reply_id)
  select
    p.id,
    case when new.parent_id is null then 'answer' else 'comment' end
      ::public.notification_kind,
    new.post_id,
    new.id
  from public.profiles p
  where p.id = recipient_id and p.id <> new.author_id and p.status = 'active'
  on conflict on constraint notifications_source_key do nothing;
  return null;
end;
$$;

-- De un mensaje eliminado ya no hay nada que revisar.
create function private.remove_reply_notifications()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.notifications where reply_id = new.id;
  return null;
end;
$$;

revoke all on function
  private.notify_reply(),
  private.remove_reply_notifications()
from public, anon, authenticated, service_role;

create trigger notify_reply
  after insert on public.replies
  for each row execute function private.notify_reply();

create trigger remove_reply_notifications
  after update of deleted_at on public.replies
  for each row when (new.deleted_at is not null)
  execute function private.remove_reply_notifications();

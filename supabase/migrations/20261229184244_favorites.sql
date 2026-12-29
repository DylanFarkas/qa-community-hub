-- Favoritos: publicaciones y respuestas guardadas (RF-018 a RF-021).
create table public.favorites (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  post_id bigint references public.posts (id) on delete cascade,
  reply_id bigint references public.replies (id) on delete cascade,
  created_at timestamptz not null default now(),
  -- Una publicación o una respuesta, nunca ambas.
  constraint favorites_one_target check (num_nonnulls(post_id, reply_id) = 1),
  constraint favorites_user_post_key unique (user_id, post_id),
  constraint favorites_user_reply_key unique (user_id, reply_id)
);

create index favorites_user_idx on public.favorites (user_id, id desc);
create index favorites_post_idx on public.favorites (post_id) where post_id is not null;
create index favorites_reply_idx on public.favorites (reply_id) where reply_id is not null;

alter table public.favorites enable row level security;
revoke all on public.favorites from anon, authenticated;
grant select on public.favorites to authenticated;
-- La persona y la fecha las pone la base de datos.
grant insert (post_id, reply_id) on public.favorites to authenticated;
grant delete on public.favorites to authenticated;

-- Son privados: ni un administrador ve los de otra persona.
create policy "Read own favorites if active" on public.favorites
  for select to authenticated
  using (user_id = (select auth.uid()) and (select private.is_active()));
create policy "Delete own favorites if active" on public.favorites
  for delete to authenticated
  using (user_id = (select auth.uid()) and (select private.is_active()));
create policy "Save visible content if active" on public.favorites
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.is_active())
    and (
      reply_id is null
      or exists (
        select 1 from public.replies r
        where r.id = reply_id and r.deleted_at is null
      )
    )
  );

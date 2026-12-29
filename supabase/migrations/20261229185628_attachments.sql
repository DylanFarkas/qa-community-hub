-- Archivos adjuntos en publicaciones y mensajes (RF-003).

-- Privado: solo se descarga con permiso. Sin HTML ni SVG, que pueden ejecutar
-- código al abrirse.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'attachments', 'attachments', false, 10 * 1024 * 1024,
  array[
    'image/png', 'image/jpeg', 'image/webp', 'image/gif',
    'application/pdf', 'text/plain', 'text/csv', 'application/json',
    'application/zip',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]
);

create table public.attachments (
  id bigint generated always as identity primary key,
  post_id bigint references public.posts (id) on delete cascade,
  reply_id bigint references public.replies (id) on delete cascade,
  -- Lugar en el bucket: "<cuenta>/<uuid>".
  path text not null constraint attachments_path_key unique,
  -- Nombre original, para mostrarlo y descargarlo.
  name text not null
    constraint attachments_name_length check (char_length(name) between 1 and 150)
    constraint attachments_name_visible
      check (
        name = btrim(name)
        and name !~ '[[:cntrl:]\u200B\u202A-\u202E\u2060-\u2069\uFEFF]'
      ),
  mime_type text not null,
  size bigint not null,
  created_at timestamptz not null default now(),
  constraint attachments_one_target check (num_nonnulls(post_id, reply_id) = 1)
);

create index attachments_post_idx on public.attachments (post_id) where post_id is not null;
create index attachments_reply_idx on public.attachments (reply_id) where reply_id is not null;

alter table public.attachments enable row level security;
revoke all on public.attachments from anon, authenticated;
grant select (id, post_id, reply_id, path, name, mime_type, size)
  on public.attachments to authenticated;
create policy "Read attachments if active" on public.attachments
  for select to authenticated using ((select private.is_active()));

-- Límites de subida: cuenta activa, 800 MB entre todos los archivos (el plan
-- gratuito bloquea el proyecto al pasar de 1 GB) y 20 archivos sin publicar
-- por persona, para que nadie llene el espacio con subidas abandonadas.
create function private.can_upload()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_active()
    and (
      select coalesce(sum((metadata ->> 'size')::bigint), 0) < 800 * 1024 * 1024
      from storage.objects
    )
    and (
      select count(*) < 20
      from storage.objects o
      where o.bucket_id = 'attachments'
        and o.owner_id = (select auth.uid())::text
        and not exists (
          select 1 from public.attachments a where a.path = o.name
        )
    );
$$;

revoke all on function private.can_upload() from public, anon, service_role;
grant execute on function private.can_upload() to authenticated;

-- Cada quien sube a su carpeta. Nadie reemplaza ni borra archivos: de eso se
-- encarga el servidor cuando dejan de usarse.
create policy "Upload attachments to own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'attachments'
    and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}$')
    and (select private.can_upload())
  );
create policy "Read published attachments" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'attachments'
    and exists (select 1 from public.attachments a where a.path = objects.name)
  );

-- Archivos que se quitaron de una publicación o de un mensaje.
create table private.discarded_files (
  path text primary key,
  discarded_at timestamptz not null default now()
);
alter table private.discarded_files enable row level security;

create function private.discard_file()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.discarded_files (path) values (old.path)
  on conflict (path) do nothing;
  return null;
end;
$$;
revoke all on function private.discard_file() from public, anon, authenticated, service_role;

create trigger discard_file
  after delete on public.attachments
  for each row execute function private.discard_file();

-- Lo que el servidor puede borrar del almacenamiento: lo descartado y lo que
-- se subió hace más de un día y no se llegó a publicar.
create function public.list_unused_files()
returns setof text
language sql
security definer
set search_path = ''
as $$
  delete from private.discarded_files d
  where not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'attachments' and o.name = d.path
  );

  select o.name
  from storage.objects o
  where o.bucket_id = 'attachments'
    and not exists (select 1 from public.attachments a where a.path = o.name)
    and (
      o.created_at < now() - interval '1 day'
      or exists (select 1 from private.discarded_files d where d.path = o.name)
    )
  order by o.created_at
  limit 100;
$$;
revoke all on function public.list_unused_files() from public, anon, authenticated;
grant execute on function public.list_unused_files() to service_role;

-- Deja en la publicación o el mensaje exactamente estos archivos:
-- [{"path": "...", "name": "..."}]. Devuelve si cambió algo.
create function private.set_attachments(
  p_post_id bigint,
  p_reply_id bigint,
  p_files jsonb
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  paths text[];
  removed integer;
  added integer;
  kept integer;
begin
  if jsonb_typeof(p_files) is distinct from 'array' or jsonb_array_length(p_files) > 5 then
    raise invalid_parameter_value using message = 'Máximo 5 archivos';
  end if;
  select coalesce(array_agg(distinct file ->> 'path'), '{}') into paths
  from jsonb_array_elements(p_files) as file;

  delete from public.attachments
  where (post_id = p_post_id or reply_id = p_reply_id) and path <> all (paths);
  get diagnostics removed = row_count;

  select count(*) into kept
  from public.attachments
  where post_id = p_post_id or reply_id = p_reply_id;

  -- El tipo y el tamaño son los que registró el almacenamiento.
  insert into public.attachments (post_id, reply_id, path, name, mime_type, size)
  select p_post_id, p_reply_id, o.name, file ->> 'name',
    o.metadata ->> 'mimetype', (o.metadata ->> 'size')::bigint
  from jsonb_array_elements(p_files) with ordinality as f (file, position)
  join storage.objects o
    on o.bucket_id = 'attachments'
    and o.name = file ->> 'path'
    and o.owner_id = (select auth.uid())::text
  where not exists (
    select 1 from public.attachments a
    where a.path = o.name and (a.post_id = p_post_id or a.reply_id = p_reply_id)
  )
  order by position;
  get diagnostics added = row_count;

  if kept + added <> jsonb_array_length(p_files) then
    raise invalid_parameter_value using message = 'Un archivo no está disponible';
  end if;
  return removed + added > 0;
end;
$$;
revoke all on function private.set_attachments(bigint, bigint, jsonb)
from public, anon, authenticated, service_role;

-- Las funciones que guardan reciben también los archivos. Al editar, sin
-- `files` se conservan los que haya.
drop function public.create_post(public.post_kind, text, text, bigint, text[]);
drop function public.update_post(bigint, text, text, bigint, text[]);
drop function public.create_reply(bigint, text, bigint);
drop function public.update_reply(bigint, text);
drop function private.create_post(public.post_kind, text, text, bigint, text[]);
drop function private.update_post(bigint, text, text, bigint, text[]);
drop function private.create_reply(bigint, text, bigint);
drop function private.update_reply(bigint, text);

create function private.create_post(
  p_kind public.post_kind,
  p_title text,
  p_body text,
  p_category_id bigint,
  p_tags text[],
  p_files jsonb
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
  perform private.assert_category_available(p_category_id);

  insert into public.posts (author_id, kind, title, body, category_id)
  values ((select auth.uid()), p_kind, p_title, p_body, p_category_id)
  returning id into new_id;

  perform private.set_post_tags(new_id, p_tags);
  perform private.set_attachments(new_id, null, p_files);
  return new_id;
end;
$$;

-- El tipo no se cambia: de él dependen el estado y las respuestas.
create function private.update_post(
  p_post_id bigint,
  p_title text,
  p_body text,
  p_category_id bigint,
  p_tags text[],
  p_files jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_category_id bigint;
  files_changed boolean := false;
begin
  perform private.assert_active();

  select category_id into current_category_id
  from public.posts
  where id = p_post_id and author_id = (select auth.uid())
  for update;
  if not found then
    raise no_data_found using message = 'La publicación no existe o no es tuya';
  end if;

  -- Puede conservar una categoría que ya se desactivó, pero no elegirla.
  if p_category_id is distinct from current_category_id then
    perform private.assert_category_available(p_category_id);
  end if;

  if p_files is not null then
    files_changed := private.set_attachments(p_post_id, null, p_files);
  end if;

  -- Guardar sin cambios no la marca como editada.
  update public.posts
  set title = p_title,
      body = p_body,
      category_id = p_category_id,
      edited_at = now()
  where id = p_post_id
    and (
      files_changed
      or (title, body, category_id)
        is distinct from (p_title, p_body, p_category_id)
    );

  perform private.set_post_tags(p_post_id, p_tags);
end;
$$;

create function private.create_reply(
  p_post_id bigint,
  p_body text,
  p_parent_id bigint,
  p_files jsonb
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

  perform private.set_attachments(null, new_id, p_files);
  return new_id;
end;
$$;

create function private.update_reply(p_reply_id bigint, p_body text, p_files jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_body text;
  files_changed boolean := false;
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

  if p_files is not null then
    files_changed := private.set_attachments(null, p_reply_id, p_files);
  end if;

  -- Guardar sin cambios no lo marca como editado.
  if files_changed or p_body is distinct from current_body then
    update public.replies
    set body = coalesce(p_body, ''), edited_at = now()
    where id = p_reply_id;
  end if;
end;
$$;

-- Borra el texto y los archivos, y deja el aviso.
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

  delete from public.attachments where reply_id = p_reply_id;
end;
$$;

create function public.create_post(
  kind public.post_kind,
  title text,
  body text,
  category_id bigint,
  tags text[] default '{}',
  files jsonb default '[]'
)
returns bigint
language sql
security invoker
set search_path = ''
as $$
  select private.create_post(kind, title, body, category_id, tags, files);
$$;

create function public.update_post(
  post_id bigint,
  title text,
  body text,
  category_id bigint,
  tags text[] default '{}',
  files jsonb default null
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.update_post(post_id, title, body, category_id, tags, files);
$$;

create function public.create_reply(
  post_id bigint,
  body text,
  parent_id bigint default null,
  files jsonb default '[]'
)
returns bigint
language sql
security invoker
set search_path = ''
as $$
  select private.create_reply(post_id, body, parent_id, files);
$$;

create function public.update_reply(
  reply_id bigint,
  body text,
  files jsonb default null
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.update_reply(reply_id, body, files);
$$;

revoke all on function
  private.create_post(public.post_kind, text, text, bigint, text[], jsonb),
  private.update_post(bigint, text, text, bigint, text[], jsonb),
  private.create_reply(bigint, text, bigint, jsonb),
  private.update_reply(bigint, text, jsonb),
  public.create_post(public.post_kind, text, text, bigint, text[], jsonb),
  public.update_post(bigint, text, text, bigint, text[], jsonb),
  public.create_reply(bigint, text, bigint, jsonb),
  public.update_reply(bigint, text, jsonb)
from public, anon, service_role;

grant execute on function
  private.create_post(public.post_kind, text, text, bigint, text[], jsonb),
  private.update_post(bigint, text, text, bigint, text[], jsonb),
  private.create_reply(bigint, text, bigint, jsonb),
  private.update_reply(bigint, text, jsonb),
  public.create_post(public.post_kind, text, text, bigint, text[], jsonb),
  public.update_post(bigint, text, text, bigint, text[], jsonb),
  public.create_reply(bigint, text, bigint, jsonb),
  public.update_reply(bigint, text, jsonb)
to authenticated;

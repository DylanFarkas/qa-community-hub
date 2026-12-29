-- Fotografía de perfil (RF-002). Va en el mismo bucket privado que los
-- adjuntos, con las mismas reglas de subida y de limpieza.
alter table public.profiles
  add column avatar_path text constraint profiles_avatar_path_key unique;
grant select (avatar_path) on public.profiles to authenticated;

create function private.is_file_used(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.attachments where path = p_path)
    or exists (select 1 from public.profiles where avatar_path = p_path);
$$;
revoke all on function private.is_file_used(text)
from public, anon, authenticated, service_role;

create or replace function private.can_upload()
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
        and not private.is_file_used(o.name)
    );
$$;

create policy "Read profile photos if active" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'attachments'
    and (select private.is_active())
    and exists (
      select 1 from public.profiles p where p.avatar_path = objects.name
    )
  );

create or replace function public.list_unused_files()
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
    and not private.is_file_used(o.name)
    and (
      o.created_at < now() - interval '1 day'
      or exists (select 1 from private.discarded_files d where d.path = o.name)
    )
  order by o.created_at
  limit 100;
$$;

-- Cambia la fotografía de quien hace la petición; sin archivo, la quita.
create function private.set_avatar(p_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  previous_path text;
begin
  perform private.assert_active();

  select avatar_path into previous_path
  from public.profiles
  where id = (select auth.uid())
  for no key update;
  if p_path is not distinct from previous_path then
    return;
  end if;

  if p_path is not null and (
    private.is_file_used(p_path)
    or not exists (
      select 1 from storage.objects
      where bucket_id = 'attachments'
        and name = p_path
        and owner_id = (select auth.uid())::text
        and metadata ->> 'mimetype' in ('image/webp', 'image/png', 'image/jpeg')
        and (metadata ->> 'size')::bigint <= 1024 * 1024
    )
  ) then
    raise invalid_parameter_value using message = 'La imagen no es válida';
  end if;

  update public.profiles set avatar_path = p_path
  where id = (select auth.uid());

  if previous_path is not null then
    insert into private.discarded_files (path) values (previous_path)
    on conflict (path) do nothing;
  end if;
end;
$$;

create function public.set_avatar(path text default null)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.set_avatar(path);
$$;

revoke all on function private.set_avatar(text), public.set_avatar(text)
  from public, anon, service_role;
grant execute on function private.set_avatar(text), public.set_avatar(text)
  to authenticated;

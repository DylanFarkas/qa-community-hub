-- Uso del almacenamiento frente al tope de subida.

-- El tope, en un solo lugar: 800 MB. El plan gratuito bloquea el proyecto al
-- pasar de 1 GB.
create function private.storage_limit()
returns bigint
language sql
immutable
set search_path = ''
as $$
  select 800 * 1024 * 1024::bigint;
$$;

create function private.storage_used()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum((metadata ->> 'size')::bigint), 0)::bigint
  from storage.objects;
$$;

create or replace function private.can_upload()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_active()
    and private.storage_used() < private.storage_limit()
    and (
      select count(*) < 20
      from storage.objects o
      where o.bucket_id = 'attachments'
        and o.owner_id = (select auth.uid())::text
        and not private.is_file_used(o.name)
    );
$$;

create function private.storage_usage()
returns table (files bigint, used_bytes bigint, limit_bytes bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();

  return query
    select
      (select count(*) from storage.objects),
      private.storage_used(),
      private.storage_limit();
end;
$$;

create function public.storage_usage()
returns table (files bigint, used_bytes bigint, limit_bytes bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.storage_usage();
$$;

revoke all on function
  private.storage_limit(), private.storage_used(),
  private.storage_usage(), public.storage_usage()
from public, anon, authenticated, service_role;
grant execute on function private.storage_usage(), public.storage_usage()
to authenticated;

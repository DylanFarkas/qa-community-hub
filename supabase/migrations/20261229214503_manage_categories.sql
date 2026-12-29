-- Un administrador crea, renombra y desactiva categorías (RF-031). No se
-- borran: las publicaciones que ya las usan las conservan.

alter table public.categories
  add constraint categories_name_visible
    check (
      name ~ '[[:alnum:]]'
      and name !~ '[[:cntrl:]\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]'
    );

-- El servidor, con la clave secreta, borra las categorías de las pruebas.
grant select, delete on public.categories to service_role;

create function private.assert_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise insufficient_privilege using message = 'Solo para administradores';
  end if;
end;
$$;

create function private.create_category(p_name text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id bigint;
begin
  perform private.assert_admin();

  -- Después de las demás, pero antes de "Otros", que está en la 1000.
  insert into public.categories (name, position)
  select btrim(p_name), least(coalesce(max(position), 0) + 10, 999)
  from public.categories
  where position < 1000
  returning id into new_id;
  return new_id;
end;
$$;

create function private.rename_category(p_category_id bigint, p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();

  update public.categories set name = btrim(p_name) where id = p_category_id;
  if not found then
    raise no_data_found using message = 'La categoría no existe';
  end if;
end;
$$;

create function private.set_category_active(
  p_category_id bigint,
  p_is_active boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();

  -- Bloquea todas: si dos administradores desactivan a la vez las dos últimas,
  -- el segundo espera y ve que ya solo queda una.
  perform 1 from public.categories order by id for no key update;

  update public.categories
  set is_active = p_is_active
  where id = p_category_id;
  if not found then
    raise no_data_found using message = 'La categoría no existe';
  end if;

  if not exists (select 1 from public.categories where is_active) then
    raise exception 'Debe quedar al menos una categoría activa';
  end if;
end;
$$;

create function public.create_category(name text)
returns bigint
language sql
security invoker
set search_path = ''
as $$
  select private.create_category(name);
$$;

create function public.rename_category(category_id bigint, name text)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.rename_category(category_id, name);
$$;

create function public.set_category_active(category_id bigint, is_active boolean)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.set_category_active(category_id, is_active);
$$;

-- assert_admin no se concede: solo la usan las demás funciones.
grant execute on function
  private.create_category(text),
  private.rename_category(bigint, text),
  private.set_category_active(bigint, boolean)
to authenticated;

revoke all on function
  public.create_category(text),
  public.rename_category(bigint, text),
  public.set_category_active(bigint, boolean)
from public, anon, service_role;

grant execute on function
  public.create_category(text),
  public.rename_category(bigint, text),
  public.set_category_active(bigint, boolean)
to authenticated;

-- Administración de cuentas (RF-030) y contraseñas temporales (RF-001).

alter table public.profiles
  add column must_change_password boolean not null default false;

-- No se concede a authenticated: nadie debe saber qué cuentas tienen una
-- contraseña temporal. Cada quien consulta la suya con my_account().
comment on column public.profiles.must_change_password is
  'La cuenta tiene una contraseña temporal y no da acceso hasta cambiarla.';

-- Solo el servidor la desmarca, después de cambiar la contraseña.
grant update (must_change_password) on public.profiles to service_role;

-- Una contraseña temporal la conoce también quien la generó, así que mientras
-- no se cambie la cuenta no puede leer ni escribir nada.
create or replace function private.is_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and status = 'active'
      and not must_change_password
  );
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and status = 'active'
      and not must_change_password
      and role = 'admin'
  );
$$;

-- Las funciones con privilegios quedan en private. Las de public, que son las
-- que ve la API, solo las llaman con los permisos de quien hace la petición.

create function private.my_account()
returns table (
  id uuid,
  full_name text,
  username text,
  role public.user_role,
  status public.user_status,
  must_change_password boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.full_name, p.username, p.role, p.status, p.must_change_password
  from public.profiles p
  where p.id = (select auth.uid());
$$;

create function public.my_account()
returns table (
  id uuid,
  full_name text,
  username text,
  role public.user_role,
  status public.user_status,
  must_change_password boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.my_account();
$$;

create function private.list_accounts()
returns table (
  id uuid,
  full_name text,
  username text,
  email text,
  role public.user_role,
  status public.user_status,
  must_change_password boolean,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise insufficient_privilege using message = 'Solo para administradores';
  end if;

  return query
    select p.id, p.full_name, p.username, u.email::text, p.role, p.status,
      p.must_change_password, p.created_at
    from public.profiles p
    join auth.users u on u.id = p.id
    order by p.created_at desc, p.id;
end;
$$;

create function public.list_accounts()
returns table (
  id uuid,
  full_name text,
  username text,
  email text,
  role public.user_role,
  status public.user_status,
  must_change_password boolean,
  created_at timestamptz
)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.list_accounts();
$$;

-- Comprueba que quien llama puede administrar esa cuenta. Como nadie puede
-- administrar la suya, siempre queda al menos un administrador activo.
create function private.assert_can_manage(account_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Bloquea las dos cuentas antes de comprobar: si dos administradores se
  -- desactivan entre sí a la vez, el segundo espera y ya no tiene permiso.
  perform 1
  from public.profiles
  where id in ((select auth.uid()), account_id)
  order by id
  for update;

  if not private.is_admin() then
    raise insufficient_privilege using message = 'Solo para administradores';
  end if;
  if account_id = (select auth.uid()) then
    raise exception 'No puedes administrar tu propia cuenta';
  end if;
end;
$$;

create function private.set_account_status(
  account_id uuid,
  new_status public.user_status
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_can_manage(account_id);

  if new_status = 'pending' then
    raise exception 'Una cuenta revisada no vuelve a quedar pendiente';
  end if;

  update public.profiles set status = new_status where id = account_id;
  if not found then
    raise no_data_found using message = 'La cuenta no existe';
  end if;
end;
$$;

create function public.set_account_status(
  account_id uuid,
  new_status public.user_status
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.set_account_status(account_id, new_status);
$$;

-- Se llama antes de poner la contraseña temporal, para que nunca exista una
-- que dé acceso sin cambiarla.
create function private.require_password_change(account_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_can_manage(account_id);

  update public.profiles
  set must_change_password = true
  where id = account_id and status = 'active';
  if not found then
    raise no_data_found using message = 'La cuenta no existe o no está activa';
  end if;
end;
$$;

create function public.require_password_change(account_id uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.require_password_change(account_id);
$$;

-- assert_can_manage no se concede: solo la usan las demás funciones.
grant execute on function
  private.my_account(),
  private.list_accounts(),
  private.set_account_status(uuid, public.user_status),
  private.require_password_change(uuid)
to authenticated;

revoke all on function
  public.my_account(),
  public.list_accounts(),
  public.set_account_status(uuid, public.user_status),
  public.require_password_change(uuid)
from public, anon, service_role;

grant execute on function
  public.my_account(),
  public.list_accounts(),
  public.set_account_status(uuid, public.user_status),
  public.require_password_change(uuid)
to authenticated;

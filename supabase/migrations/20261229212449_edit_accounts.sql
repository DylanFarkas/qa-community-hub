-- Un administrador corrige el nombre, el cargo y el rol de otra persona
-- (RF-030). El nombre de usuario no cambia: dejaría sin enlace las menciones
-- que ya se escribieron.

create function private.update_account(
  account_id uuid,
  new_full_name text,
  new_job_title text,
  new_role public.user_role
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_can_manage(account_id);

  update public.profiles
  set full_name = btrim(new_full_name),
    job_title = nullif(btrim(new_job_title), ''),
    role = new_role
  where id = account_id;
  if not found then
    raise no_data_found using message = 'La cuenta no existe';
  end if;
end;
$$;

create function public.update_account(
  account_id uuid,
  new_full_name text,
  new_job_title text,
  new_role public.user_role
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.update_account(
    account_id, new_full_name, new_job_title, new_role);
$$;

grant execute on function
  private.update_account(uuid, text, text, public.user_role)
to authenticated;

revoke all on function
  public.update_account(uuid, text, text, public.user_role)
from public, anon, service_role;

grant execute on function
  public.update_account(uuid, text, text, public.user_role)
to authenticated;

-- La lista de cuentas incluye el cargo, para poder editarlo. Cambiar lo que
-- devuelve una función obliga a crearla de nuevo, con sus permisos.
drop function public.list_accounts();
drop function private.list_accounts();

create function private.list_accounts()
returns table (
  id uuid,
  full_name text,
  username text,
  job_title text,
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
    select p.id, p.full_name, p.username, p.job_title, u.email::text, p.role,
      p.status, p.must_change_password, p.created_at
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
  job_title text,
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

grant execute on function private.list_accounts() to authenticated;
revoke all on function public.list_accounts() from public, anon, service_role;
grant execute on function public.list_accounts() to authenticated;

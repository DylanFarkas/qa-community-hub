-- Perfiles, roles y estados de cuenta (RF-001, RF-030).

-- Funciones internas. Este esquema no se expone en la API; authenticated solo
-- puede usar las funciones que las políticas de acceso necesitan.
create schema private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- Por defecto, Postgres deja que cualquiera ejecute una función nueva y
-- Supabase da algunos permisos sobre las tablas nuevas. Aquí todo permiso se
-- concede de forma explícita.
alter default privileges for role postgres
  revoke execute on functions from public;
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;

create extension if not exists unaccent with schema extensions;

create type public.user_role as enum ('member', 'admin');
create type public.user_status as enum ('pending', 'active', 'inactive');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null
    constraint profiles_full_name_length
      check (char_length(btrim(full_name)) between 2 and 80)
    -- Caracteres de control e invisibles, que sirven para imitar otro nombre.
    constraint profiles_full_name_visible
      check (full_name !~ '[[:cntrl:]\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]'),
  username text not null
    constraint profiles_username_key unique
    constraint profiles_username_format
      check (
        username ~ '^[a-z0-9]+(\.[a-z0-9]+)*$'
        and char_length(username) between 2 and 30
      ),
  job_title text
    constraint profiles_job_title_length
      check (char_length(btrim(job_title)) between 2 and 80),
  role public.user_role not null default 'member',
  status public.user_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Datos visibles de cada integrante, con su rol y el estado de su cuenta.';
comment on column public.profiles.username is
  'Nombre para las menciones. Se genera a partir del nombre completo.';

-- Consultan la tabla y no el token, para que desactivar una cuenta o quitar un
-- rol surta efecto de inmediato. Son security definer porque se usan en las
-- políticas de la propia tabla profiles, que de otro modo se llamarían a sí
-- mismas. Solo informan sobre quien hace la petición.
create function private.is_active()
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
  );
$$;

create function private.is_admin()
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
      and role = 'admin'
  );
$$;

grant execute on function private.is_active() to authenticated;
grant execute on function private.is_admin() to authenticated;

-- "Ana María Pérez" -> "ana.maria.perez"
create function private.username_from_name(full_name text)
returns text
language sql
stable
set search_path = ''
as $$
  with slug as (
    select btrim(
      regexp_replace(lower(extensions.unaccent($1)), '[^a-z0-9]+', '.', 'g'),
      '.'
    ) as value
  ),
  -- Deja espacio para el número que se agrega si el nombre ya está en uso.
  shortened as (
    select btrim(left(value, 24), '.') as value from slug
  )
  select case when char_length(value) >= 2 then value else 'integrante' end
  from shortened;
$$;

-- Crea el perfil de cada cuenta nueva. raw_user_meta_data lo escribe quien se
-- registra: de ahí solo se toma el nombre, nunca el rol ni el estado.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_name text := coalesce(new.raw_user_meta_data ->> 'full_name', '');
  base_username text;
  candidate text;
  attempt integer := 1;
begin
  clean_name := regexp_replace(
    clean_name, '[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]', '', 'g');
  clean_name := regexp_replace(clean_name, '[[:space:][:cntrl:]]+', ' ', 'g');
  clean_name := btrim(left(btrim(clean_name), 80));
  if char_length(clean_name) < 2 then
    clean_name := 'Integrante';
  end if;

  base_username := private.username_from_name(clean_name);
  candidate := base_username;

  loop
    insert into public.profiles (id, full_name, username)
    values (new.id, clean_name, candidate)
    on conflict (username) do nothing;

    exit when found;

    attempt := attempt + 1;
    candidate := base_username || attempt;
  end loop;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function private.handle_new_user();

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger set_updated_at
  before update on public.profiles
  for each row
  execute function private.set_updated_at();

alter table public.profiles enable row level security;

revoke all on public.profiles from anon, authenticated;

-- Por columna: una columna nueva no se expone hasta concederla aquí.
grant select (
  id, full_name, username, job_title, role, status, created_at, updated_at
) on public.profiles to authenticated;

-- El rol, el estado y el nombre de usuario no se pueden cambiar desde la API.
grant update (full_name, job_title) on public.profiles to authenticated;

create policy "Read own profile, or approved profiles if active"
  on public.profiles
  for select
  to authenticated
  using (
    id = (select auth.uid())
    or (status <> 'pending' and (select private.is_active()))
    or (select private.is_admin())
  );

create policy "Update own profile if active"
  on public.profiles
  for update
  to authenticated
  using (id = (select auth.uid()) and (select private.is_active()))
  with check (id = (select auth.uid()));

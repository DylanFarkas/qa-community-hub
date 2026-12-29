-- Categorías, etiquetas y publicaciones (RF-003, RF-005, RF-006, RF-007).

create type public.post_kind as enum ('question', 'contribution');

create table public.categories (
  id bigint generated always as identity primary key,
  name text not null
    constraint categories_name_length
      check (name = btrim(name) and char_length(name) between 2 and 50),
  -- Lugar en las listas; "Otros" va al final.
  position integer not null,
  -- Una categoría desactivada se conserva en las publicaciones que ya la usan.
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index categories_name_key on public.categories (lower(name));

insert into public.categories (name, position) values
  ('Consultas QA', 10),
  ('Pruebas funcionales', 20),
  ('Automatización', 30),
  ('Herramientas y tecnologías', 40),
  ('Procesos bancarios', 50),
  ('Buenas prácticas', 60),
  ('Lecciones aprendidas', 70),
  ('Otros', 1000);

create table public.tags (
  id bigint generated always as identity primary key,
  -- Como se muestra, con tildes: "automatización".
  name text not null
    constraint tags_name_length check (char_length(name) between 1 and 30),
  -- Como se compara, sin tildes: "automatizacion".
  slug text not null
    constraint tags_slug_key unique
    constraint tags_slug_format check (slug ~ '^[a-z0-9.][a-z0-9.+#/_-]*$'),
  created_at timestamptz not null default now()
);

create table public.posts (
  id bigint generated always as identity primary key,
  -- Sin cascade: borrar una cuenta no debe borrar el conocimiento que
  -- compartió. Para quitar el acceso, la cuenta se desactiva.
  author_id uuid not null references public.profiles (id) on delete restrict,
  kind public.post_kind not null,
  title text not null
    constraint posts_title_length check (char_length(title) between 5 and 150)
    -- Una sola línea con algo legible, sin caracteres invisibles ni que
    -- alteren la dirección del texto. \u200D se admite: lo usan los emojis.
    constraint posts_title_visible
      check (
        title = btrim(title)
        and title ~ '[[:alnum:]]'
        and title !~ '[[:cntrl:]\u200B\u202A-\u202E\u2060-\u2069\uFEFF]'
      ),
  body text not null
    constraint posts_body_length
      check (body ~ '\S' and char_length(body) <= 20000),
  category_id bigint not null references public.categories (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Última vez que el autor cambió algo; updated_at cambia por otros motivos.
  edited_at timestamptz
);

comment on column public.posts.body is
  'Markdown escrito por el autor. Se debe mostrar sin interpretar HTML.';

create table public.post_tags (
  post_id bigint not null references public.posts (id) on delete cascade,
  tag_id bigint not null references public.tags (id) on delete restrict,
  primary key (post_id, tag_id)
);

-- Muro, publicaciones de una persona, de una categoría y de una etiqueta.
create index posts_created_at_idx on public.posts (created_at desc, id desc);
create index posts_author_idx on public.posts (author_id, created_at desc, id desc);
create index posts_category_idx on public.posts (category_id, created_at desc, id desc);
create index post_tags_tag_idx on public.post_tags (tag_id, post_id);

create trigger set_updated_at
  before update on public.categories
  for each row execute function private.set_updated_at();

create trigger set_updated_at
  before update on public.posts
  for each row execute function private.set_updated_at();

-- Lectura: solo cuentas activas. Escritura: solo con las funciones de abajo,
-- que guardan la publicación y sus etiquetas a la vez.
alter table public.categories enable row level security;
alter table public.tags enable row level security;
alter table public.posts enable row level security;
alter table public.post_tags enable row level security;

revoke all on public.categories, public.tags, public.posts, public.post_tags
  from anon, authenticated;

grant select (id, name, position, is_active) on public.categories to authenticated;
grant select (id, name, slug) on public.tags to authenticated;
grant select (
  id, author_id, kind, title, body, category_id, created_at, edited_at
) on public.posts to authenticated;
grant select (post_id, tag_id) on public.post_tags to authenticated;

create policy "Read categories if active" on public.categories
  for select to authenticated using ((select private.is_active()));
create policy "Read tags if active" on public.tags
  for select to authenticated using ((select private.is_active()));
create policy "Read posts if active" on public.posts
  for select to authenticated using ((select private.is_active()));
create policy "Read post tags if active" on public.post_tags
  for select to authenticated using ((select private.is_active()));

-- El servidor, con la clave secreta, borra los datos de las pruebas.
grant select, delete on public.posts to service_role;

create function private.assert_active()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_active() then
    raise insufficient_privilege using message = 'La cuenta no está activa';
  end if;
end;
$$;

create function private.assert_category_available(p_category_id bigint)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.categories where id = p_category_id and is_active
  ) then
    raise invalid_parameter_value using message = 'La categoría no está disponible';
  end if;
end;
$$;

-- "  #Automatización  Móvil " -> "automatización-móvil"
create function private.tag_name(raw text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(
    btrim(regexp_replace(lower($1), '^[\s#]+', '')), '\s+', '-', 'g');
$$;

-- Reemplaza las etiquetas de una publicación y crea las que no existan.
create function private.set_post_tags(p_post_id bigint, p_tags text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  slugs text[];
begin
  -- Rechaza listas enormes antes de procesarlas.
  if coalesce(cardinality(p_tags), 0) > 20 then
    raise invalid_parameter_value using message = 'Demasiadas etiquetas';
  end if;

  with requested as (
    select private.tag_name(raw) as name, ordinality
    from unnest(p_tags) with ordinality as t (raw, ordinality)
  ),
  -- Si se repite con y sin tilde, vale la primera.
  wanted as (
    select distinct on (slug) name, slug
    from (
      select name, lower(extensions.unaccent(name)) as slug, ordinality
      from requested
      where name <> ''
    ) as normalized
    order by slug, ordinality
  ),
  -- Orden fijo: dos publicaciones simultáneas no se bloquean entre sí.
  created as (
    insert into public.tags (name, slug)
    select name, slug from wanted order by slug
    on conflict (slug) do nothing
  )
  select coalesce(array_agg(slug), '{}') into slugs from wanted;

  if cardinality(slugs) > 5 then
    raise invalid_parameter_value using message = 'Máximo 5 etiquetas';
  end if;

  delete from public.post_tags pt
  using public.tags t
  where pt.post_id = p_post_id and t.id = pt.tag_id and t.slug <> all (slugs);

  insert into public.post_tags (post_id, tag_id)
  select p_post_id, id from public.tags where slug = any (slugs)
  on conflict do nothing;
end;
$$;

create function private.create_post(
  p_kind public.post_kind,
  p_title text,
  p_body text,
  p_category_id bigint,
  p_tags text[]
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
  return new_id;
end;
$$;

-- El tipo no se cambia: de él dependen el estado y las respuestas.
create function private.update_post(
  p_post_id bigint,
  p_title text,
  p_body text,
  p_category_id bigint,
  p_tags text[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_category_id bigint;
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

  -- Guardar sin cambios no la marca como editada.
  update public.posts
  set title = p_title,
      body = p_body,
      category_id = p_category_id,
      edited_at = now()
  where id = p_post_id
    and (title, body, category_id)
      is distinct from (p_title, p_body, p_category_id);

  perform private.set_post_tags(p_post_id, p_tags);
end;
$$;

create function private.delete_post(p_post_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_active();

  delete from public.posts
  where id = p_post_id and author_id = (select auth.uid());
  if not found then
    raise no_data_found using message = 'La publicación no existe o no es tuya';
  end if;
end;
$$;

create function public.create_post(
  kind public.post_kind,
  title text,
  body text,
  category_id bigint,
  tags text[] default '{}'
)
returns bigint
language sql
security invoker
set search_path = ''
as $$
  select private.create_post(kind, title, body, category_id, tags);
$$;

create function public.update_post(
  post_id bigint,
  title text,
  body text,
  category_id bigint,
  tags text[] default '{}'
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.update_post(post_id, title, body, category_id, tags);
$$;

create function public.delete_post(post_id bigint)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.delete_post(post_id);
$$;

grant execute on function
  private.create_post(public.post_kind, text, text, bigint, text[]),
  private.update_post(bigint, text, text, bigint, text[]),
  private.delete_post(bigint)
to authenticated;

revoke all on function
  public.create_post(public.post_kind, text, text, bigint, text[]),
  public.update_post(bigint, text, text, bigint, text[]),
  public.delete_post(bigint)
from public, anon, service_role;

grant execute on function
  public.create_post(public.post_kind, text, text, bigint, text[]),
  public.update_post(bigint, text, text, bigint, text[]),
  public.delete_post(bigint)
to authenticated;

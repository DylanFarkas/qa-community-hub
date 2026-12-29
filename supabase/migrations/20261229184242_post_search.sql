-- Búsqueda en español por título y contenido (RF-022, RF-024).

-- Deja el texto como se compara: sin tildes, sin signos y con la terminación
-- "ción" que el diccionario necesita para reunir "validación" y "validaciones".
-- "más" y "también" se quitan porque sin tilde el diccionario no las reconoce
-- como palabras vacías. Es inmutable mientras no cambie el diccionario de
-- unaccent, que aquí no se modifica.
create function private.search_text(raw text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(
    regexp_replace(
      regexp_replace(
        extensions.unaccent('extensions.unaccent'::regdictionary, lower($1)),
        '[^[:alnum:]]+', ' ', 'g'),
      '\m(mas|tambien)\M', '', 'g'),
    'cion\M', 'ción', 'g');
$$;

-- Lo que alguien escribe en el buscador. Admite "frases exactas" y -excluir.
create function private.search_query(raw text)
returns tsquery
language sql
immutable
set search_path = ''
as $$
  select websearch_to_tsquery(
    'pg_catalog.spanish',
    string_agg(
      case
        when term ~ '^-?"' then
          substring(term from '^-?"') || private.search_text(term) || '"'
        when term ~ '^-' then
          '-"' || private.search_text(term) || '"'
        else private.search_text(term)
      end,
      ' ')
  )
  from regexp_matches(left($1, 200), '-?"[^"]*"?|\S+', 'g') as t (terms),
    lateral (select terms[1] as term) as u;
$$;

-- El título pesa más que el contenido, por si se ordena por relevancia.
alter table public.posts
  add column search tsvector not null generated always as (
    setweight(to_tsvector('pg_catalog.spanish', private.search_text(title)), 'A')
    || setweight(to_tsvector('pg_catalog.spanish', private.search_text(body)), 'B')
  ) stored;

create index posts_search_idx on public.posts using gin (search);

-- search_posts devuelve filas completas, y para eso se deben poder leer todas
-- sus columnas. Ninguna de estas dos dice algo que no se vea en la publicación.
grant select (search, updated_at) on public.posts to authenticated;

-- Con las reglas de acceso de quien busca. Los filtros y el orden se aplican
-- sobre el resultado.
create function public.search_posts(query text)
returns setof public.posts
language sql
stable
security invoker
set search_path = ''
as $$
  select p.* from public.posts p
  where p.search @@ private.search_query(query);
$$;

revoke all on function
  private.search_text(text), private.search_query(text), public.search_posts(text)
from public, anon, service_role;
grant execute on function
  private.search_text(text), private.search_query(text), public.search_posts(text)
to authenticated;

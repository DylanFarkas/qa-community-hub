begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(30);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000051', 'ana@prueba.invalid', '{"full_name": "Prueba Ana"}'),
  ('00000000-0000-4000-8000-000000000052', 'beto@prueba.invalid', '{"full_name": "Prueba Beto"}'),
  ('00000000-0000-4000-8000-000000000053', 'admin@prueba.invalid', '{"full_name": "Prueba Admin"}'),
  ('00000000-0000-4000-8000-000000000054', 'pendiente@prueba.invalid', '{"full_name": "Prueba Pendiente"}');
update profiles set status = 'active' where id in ('00000000-0000-4000-8000-000000000051', '00000000-0000-4000-8000-000000000052');
update profiles set status = 'active', role = 'admin' where id = '00000000-0000-4000-8000-000000000053';

-- Los identificadores se guardan para usarlos con cualquier rol.
create temp table ids (key text primary key, id bigint);
grant all on ids to public;
insert into categories (name, position) values ('Prueba Uno', 1), ('Prueba Dos', 2);
with created as (
  insert into posts (author_id, kind, title, body, category_id)
  select '00000000-0000-4000-8000-000000000051', 'question', title, body, (select id from categories where name = category)
  from (values
    ('zqa automatización de regresión', 'Uso Node.js y *Newman* con `user_id`.', 'Prueba Uno'),
    ('zqb código en C#', 'La validación zqtexto del pre-request falla más veces.', 'Prueba Uno'),
    ('zqc sesiones y categorías', '¿Cómo pruebo CI/CD con zqtexto?', 'Prueba Dos')
  ) as t (title, body, category)
  returning id, title
)
insert into ids select left(title, 3), id from created;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000051", "role": "authenticated"}';
select set_eq($$select key from public.search_posts('zqa automatizacion') p join ids on ids.id = p.id$$, array['zqa'], 'encuentra sin tilde lo escrito con tilde');
select set_eq($$select key from public.search_posts('ZQA AUTOMATIZACIÓN') p join ids on ids.id = p.id$$, array['zqa'], 'no distingue mayúsculas');
select set_eq($$select key from public.search_posts('zqa automatizaciones regresiones') p join ids on ids.id = p.id$$, array['zqa'], 'encuentra el singular con el plural');
select set_eq($$select key from public.search_posts('zqc sesion categoria') p join ids on ids.id = p.id$$, array['zqc'], 'encuentra el plural con el singular y sin tildes');
select set_eq($$select key from public.search_posts('zqtexto') p join ids on ids.id = p.id$$, array['zqb', 'zqc'], 'busca en el contenido');
select set_eq($$select key from public.search_posts('zqa newman') p join ids on ids.id = p.id$$, array['zqa'], 'el formato Markdown no estorba');
select set_eq($$select key from public.search_posts('zqa node') p join ids on ids.id = p.id$$, array['zqa'], 'encuentra una parte de un término con punto');
select set_eq($$select key from public.search_posts('zqa user_id') p join ids on ids.id = p.id$$, array['zqa'], 'encuentra un término con guion bajo');
select set_eq($$select key from public.search_posts('zqb pre-request') p join ids on ids.id = p.id$$, array['zqb'], 'un guion dentro de una palabra no excluye nada');
select set_eq($$select key from public.search_posts('zqc ci/cd') p join ids on ids.id = p.id$$, array['zqc'], 'encuentra un término con barra');
select set_eq($$select key from public.search_posts('zqtexto -validacion') p join ids on ids.id = p.id$$, array['zqc'], 'un guion delante excluye');
select set_eq($$select key from public.search_posts('zqtexto -"validación zqtexto"') p join ids on ids.id = p.id$$, array['zqc'], 'también excluye frases');
select set_eq($$select key from public.search_posts('"validación zqtexto"') p join ids on ids.id = p.id$$, array['zqb'], 'busca frases exactas');
select is_empty($$select key from public.search_posts('"zqtexto validación"') p join ids on ids.id = p.id$$, 'en una frase importa el orden');
select set_eq($$select key from public.search_posts('zqb más') p join ids on ids.id = p.id$$, array['zqb'], 'las palabras vacías no estorban');
select is_empty($$select key from public.search_posts('zqa zqb') p join ids on ids.id = p.id$$, 'exige todas las palabras');
select is_empty($$select key from public.search_posts('') p join ids on ids.id = p.id$$, 'una búsqueda vacía no devuelve nada');
select is_empty($$select key from public.search_posts('" - () & | ! :* <->') p join ids on ids.id = p.id$$, 'los signos sueltos no fallan');
select lives_ok($$select count(*) from public.search_posts(repeat('"-a ', 50000))$$, 'una búsqueda enorme no falla');
select public.update_post((select id from ids where key = 'zqa'), 'zqa título nuevo', 'Contenido', (select category_id from public.posts where id = (select id from ids where key = 'zqa')));
select is_empty($$select key from public.search_posts('zqa automatizacion') p join ids on ids.id = p.id$$, 'al editar deja de encontrarse por lo que ya no dice');
select set_eq($$select key from public.search_posts('zqa titulo') p join ids on ids.id = p.id$$, array['zqa'], 'y se encuentra por lo nuevo');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000054", "role": "authenticated"}';
select is_empty($$select key from public.search_posts('zqtexto') p join ids on ids.id = p.id$$, 'una cuenta pendiente no encuentra nada');
set local role anon;
select throws_ok($$select public.search_posts('zqtexto')$$, '42501', null, 'sin sesión no se busca');

-- Relacionadas
reset role;
insert into tags (name, slug) values ('zq-uno', 'zq-uno'), ('zq-dos', 'zq-dos');
insert into post_tags
  select ids.id, tags.id from ids, tags
  where (ids.key, tags.slug) in (('zqa', 'zq-uno'), ('zqa', 'zq-dos'), ('zqc', 'zq-uno'));
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000051", "role": "authenticated"}';
select is((select array_agg(key order by n) from public.related_posts((select id from ids where key = 'zqa')) with ordinality as p (id, author_id, kind, title, body, category_id, created_at, updated_at, edited_at, first_answered_at, solution_id, status, search, n) join ids on ids.id = p.id), array['zqc', 'zqb'], 'primero la que comparte etiqueta y luego la de la misma categoría');
select set_eq($$select key from public.related_posts((select id from ids where key = 'zqb')) p join ids on ids.id = p.id$$, array['zqa'], 'sin etiquetas, las de la misma categoría');
select set_eq($$select key from public.related_posts((select id from ids where key = 'zqc')) p join ids on ids.id = p.id$$, array['zqa'], 'una etiqueta en común basta');
select is_empty('select id from public.related_posts(-1)', 'una publicación que no existe no tiene relacionadas');
reset role;
insert into posts (author_id, kind, title, body, category_id) select '00000000-0000-4000-8000-000000000051', 'question', 'Relleno ' || n, 'x', (select id from categories where name = 'Prueba Uno') from generate_series(1, 9) n;
set local role authenticated;
select is((select count(*) from public.related_posts((select id from ids where key = 'zqa'))), 5::bigint, 'muestra cinco como máximo');
select ok(exists (select 1 from public.related_posts((select id from ids where key = 'zqa')) where id = (select id from ids where key = 'zqc')), 'las que comparten etiqueta no quedan fuera');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000054", "role": "authenticated"}';
select is_empty($$select id from public.related_posts((select id from ids where key = 'zqa'))$$, 'una cuenta pendiente no ve relacionadas');
reset role;

select * from finish();
rollback;

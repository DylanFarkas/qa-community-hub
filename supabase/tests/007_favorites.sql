begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(23);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000061', 'ana@prueba.invalid', '{"full_name": "Prueba Ana"}'),
  ('00000000-0000-4000-8000-000000000062', 'beto@prueba.invalid', '{"full_name": "Prueba Beto"}'),
  ('00000000-0000-4000-8000-000000000063', 'admin@prueba.invalid', '{"full_name": "Prueba Admin"}'),
  ('00000000-0000-4000-8000-000000000064', 'pendiente@prueba.invalid', '{"full_name": "Prueba Pendiente"}');
update profiles set status = 'active' where id in ('00000000-0000-4000-8000-000000000061', '00000000-0000-4000-8000-000000000062');
update profiles set status = 'active', role = 'admin' where id = '00000000-0000-4000-8000-000000000063';

-- Los identificadores se guardan para usarlos con cualquier rol.
create temp table ids (key text primary key, id bigint);
grant all on ids to public;
with p as (
  insert into posts (author_id, kind, title, body, category_id)
  values ('00000000-0000-4000-8000-000000000061', 'question', 'Prueba pregunta', 'Contenido', (select id from categories where name = 'Otros'))
  returning id
)
insert into ids select 'pregunta', id from p;
with r as (
  insert into replies (post_id, author_id, body)
  select (select id from ids where key = 'pregunta'), '00000000-0000-4000-8000-000000000061', body from (values ('vigente'), ('borrable')) as t (body)
  returning id, body
)
insert into ids select body, id from r;

set local role anon;
select throws_ok($$select id from public.favorites$$, '42501', null, 'sin sesión no se leen favoritos');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000062", "role": "authenticated"}';
select lives_ok($$insert into public.favorites (post_id) values ((select id from ids where key = 'pregunta'))$$, 'guarda una publicación');
select lives_ok($$insert into public.favorites (reply_id) values ((select id from ids where key = 'vigente')), ((select id from ids where key = 'borrable'))$$, 'guarda respuestas');
select set_eq('select user_id::text from public.favorites', array['00000000-0000-4000-8000-000000000062'], 'quedan a nombre de quien los guarda');
select throws_ok($$insert into public.favorites (post_id) values ((select id from ids where key = 'pregunta'))$$, '23505', null, 'no se guarda dos veces la misma publicación');
select throws_ok($$insert into public.favorites (reply_id) values ((select id from ids where key = 'vigente'))$$, '23505', null, 'ni la misma respuesta');
select throws_ok($$insert into public.favorites (post_id, reply_id) values ((select id from ids where key = 'pregunta'), (select id from ids where key = 'vigente'))$$, '23514', null, 'es una publicación o una respuesta, no ambas');
select throws_ok($$insert into public.favorites (post_id) values (null)$$, '23514', null, 'no puede estar vacío');
select throws_ok($$insert into public.favorites (post_id) values (-1)$$, '23503', null, 'no se guarda algo que no existe');
select throws_ok($$insert into public.favorites (user_id, post_id) values ('00000000-0000-4000-8000-000000000061', (select id from ids where key = 'pregunta'))$$, '42501', null, 'nadie guarda a nombre de otra persona');
select throws_ok($$update public.favorites set reply_id = null$$, '42501', null, 'un favorito no se modifica');

-- Son privados
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000061", "role": "authenticated"}';
select is_empty('select id from public.favorites', 'quien escribió la publicación no ve quién la guardó');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000063", "role": "authenticated"}';
select is_empty('select id from public.favorites', 'un administrador no ve los favoritos de otra persona');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000064", "role": "authenticated"}';
select is_empty('select id from public.favorites', 'una cuenta pendiente no ve favoritos');
select throws_ok($$insert into public.favorites (post_id) values ((select id from ids where key = 'pregunta'))$$, '42501', null, 'una cuenta pendiente no guarda');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000063", "role": "authenticated"}';
select is_empty('delete from public.favorites returning id', 'nadie retira los favoritos de otra persona');

-- Contenido eliminado
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000061", "role": "authenticated"}';
select public.delete_reply((select id from ids where key = 'borrable'));
select throws_ok($$insert into public.favorites (reply_id) values ((select id from ids where key = 'borrable'))$$, '42501', null, 'no se guarda una respuesta eliminada');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000062", "role": "authenticated"}';
select is((select count(*) from public.favorites), 3::bigint, 'lo ya guardado se conserva, con el aviso');

-- Retirar no afecta el contenido
select results_eq($$delete from public.favorites where post_id = (select id from ids where key = 'pregunta') returning post_id$$, $$select (select id from ids where key = 'pregunta')$$, 'retira la publicación de sus favoritos');
select ok(exists (select 1 from public.posts where id = (select id from ids where key = 'pregunta')), 'la publicación sigue existiendo');

-- Eliminar una publicación la quita de los favoritos
select lives_ok($$insert into public.favorites (post_id) values ((select id from ids where key = 'pregunta'))$$, 'la vuelve a guardar');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000061", "role": "authenticated"}';
select public.delete_reply((select id from ids where key = 'vigente'));
select lives_ok($$select public.delete_post((select id from ids where key = 'pregunta'))$$, 'guardar una publicación no impide que su autor la elimine');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000062", "role": "authenticated"}';
select is_empty('select id from public.favorites', 'y desaparece de los favoritos');
reset role;

select * from finish();
rollback;

begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(51);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000041', 'ana@prueba.invalid', '{"full_name": "Prueba Ana"}'),
  ('00000000-0000-4000-8000-000000000042', 'beto@prueba.invalid', '{"full_name": "Prueba Beto"}'),
  ('00000000-0000-4000-8000-000000000043', 'admin@prueba.invalid', '{"full_name": "Prueba Admin"}'),
  ('00000000-0000-4000-8000-000000000044', 'pendiente@prueba.invalid', '{"full_name": "Prueba Pendiente"}');
update profiles set status = 'active' where id in ('00000000-0000-4000-8000-000000000041', '00000000-0000-4000-8000-000000000042');
update profiles set status = 'active', role = 'admin' where id = '00000000-0000-4000-8000-000000000043';

-- Los identificadores se guardan para usarlos con cualquier rol.
create temp table ids (key text primary key, id bigint);
grant all on ids to public;
with created as (
  insert into posts (author_id, kind, title, body, category_id)
  select '00000000-0000-4000-8000-000000000041', kind::post_kind, title, 'Contenido', (select id from categories where name = 'Otros')
  from (values ('question', 'Prueba pregunta'), ('contribution', 'Prueba aporte')) as t (kind, title)
  returning id, title
)
insert into ids select split_part(title, ' ', 2), id from created;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000041", "role": "authenticated"}';
select is((select status::text from public.posts where id = (select id from ids where key = 'pregunta')), 'pending', 'una pregunta nueva está pendiente');
select is((select status::text from public.posts where id = (select id from ids where key = 'aporte')), null, 'un aporte no tiene estado');

-- Pendiente: solo cuenta una respuesta de otra persona
select lives_ok($$insert into ids select 'propia', public.create_reply((select id from ids where key = 'pregunta'), 'Mensaje')$$, 'quien pregunta responde su propia pregunta');
select is((select status::text from public.posts where id = (select id from ids where key = 'pregunta')), 'pending', 'la autorrespuesta no la saca de pendiente');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000042", "role": "authenticated"}';
select lives_ok($$insert into ids select 'comentario', public.create_reply((select id from ids where key = 'pregunta'), 'Mensaje', (select id from ids where key = 'propia'))$$, 'otra persona comenta esa respuesta');
select is((select status::text from public.posts where id = (select id from ids where key = 'pregunta')), 'pending', 'un comentario no la saca de pendiente');

-- En conversación
select lives_ok($$insert into ids select 'primera', public.create_reply((select id from ids where key = 'pregunta'), 'Mensaje')$$, 'otra persona responde');
select is((select status::text from public.posts where id = (select id from ids where key = 'pregunta')), 'in_conversation', 'una respuesta de otra persona la pasa a en conversación');
select is((select first_answered_at from public.posts where id = (select id from ids where key = 'pregunta')), (select created_at from public.replies where id = (select id from ids where key = 'primera')), 'guarda cuándo llegó la primera respuesta');
select lives_ok($$select public.delete_reply((select id from ids where key = 'primera'))$$, 'se elimina la única respuesta ajena');
select is((select status::text from public.posts where id = (select id from ids where key = 'pregunta')), 'pending', 'vuelve a pendiente');
select ok((select first_answered_at is null from public.posts where id = (select id from ids where key = 'pregunta')), 'y deja de tener primera respuesta');
select lives_ok($$insert into ids select 'segunda', public.create_reply((select id from ids where key = 'pregunta'), 'Mensaje')$$, 'llega otra respuesta');
select is((select status::text from public.posts where id = (select id from ids where key = 'pregunta')), 'in_conversation', 'vuelve a en conversación');
select lives_ok($$insert into ids select 'en_aporte', public.create_reply((select id from ids where key = 'aporte'), 'Mensaje')$$, 'alguien responde el aporte');
select is((select status::text from public.posts where id = (select id from ids where key = 'aporte')), null, 'el aporte sigue sin estado');

-- Quién puede marcar la solución
select throws_ok($$select public.set_solution((select id from ids where key = 'pregunta'), (select id from ids where key = 'segunda'))$$, 'P0002', null, 'quien responde no marca su respuesta como solución');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000043", "role": "authenticated"}';
select throws_ok($$select public.set_solution((select id from ids where key = 'pregunta'), (select id from ids where key = 'segunda'))$$, 'P0002', null, 'un administrador tampoco la marca por quien preguntó');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000044", "role": "authenticated"}';
select throws_ok($$select public.set_solution((select id from ids where key = 'pregunta'), (select id from ids where key = 'segunda'))$$, '42501', null, 'una cuenta pendiente no marca soluciones');
set local role anon;
select throws_ok($$select public.set_solution((select id from ids where key = 'pregunta'), (select id from ids where key = 'segunda'))$$, '42501', null, 'sin sesión no se marcan soluciones');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000041", "role": "authenticated"}';

-- Qué puede ser solución
select throws_ok($$select public.set_solution((select id from ids where key = 'pregunta'), (select id from ids where key = 'comentario'))$$, 'P0002', null, 'un comentario no puede ser solución');
select throws_ok($$select public.set_solution((select id from ids where key = 'pregunta'), (select id from ids where key = 'primera'))$$, 'P0002', null, 'una respuesta eliminada no puede ser solución');
select throws_ok($$select public.set_solution((select id from ids where key = 'pregunta'), (select id from ids where key = 'en_aporte'))$$, 'P0002', null, 'una respuesta de otra publicación no puede ser solución');
select throws_ok($$select public.set_solution((select id from ids where key = 'aporte'), (select id from ids where key = 'en_aporte'))$$, 'P0002', null, 'un aporte no tiene solución');
select throws_ok($$update public.posts set solution_id = (select id from ids where key = 'segunda') where id = (select id from ids where key = 'pregunta')$$, '42501', null, 'la solución no se escribe directo en la tabla');
select throws_ok($$update public.posts set status = 'solved' where id = (select id from ids where key = 'pregunta')$$, '428C9', null, 'el estado no se escribe directo en la tabla');
reset role;
select throws_ok($$update posts set solution_id = (select id from ids where key = 'en_aporte') where id = (select id from ids where key = 'pregunta')$$, '23503', null, 'ni el servidor acepta la solución de otra publicación');
select throws_ok($$update posts set status = 'solved' where id = (select id from ids where key = 'pregunta')$$, '428C9', null, 'ni el servidor puede escribir el estado');
set local role authenticated;

-- Solucionada
select lives_ok($$select public.set_solution((select id from ids where key = 'pregunta'), (select id from ids where key = 'segunda'))$$, 'quien pregunta marca una respuesta como solución');
select is((select status::text from public.posts where id = (select id from ids where key = 'pregunta')), 'solved', 'pasa a solucionada');
select ok((select edited_at is null from public.posts where id = (select id from ids where key = 'pregunta')), 'marcar la solución no cuenta como edición');
select lives_ok($$select public.set_solution((select id from ids where key = 'pregunta'), (select id from ids where key = 'propia'))$$, 'cambia la solución por su propia respuesta');
select is((select solution_id from public.posts where id = (select id from ids where key = 'pregunta')), (select id from ids where key = 'propia'), 'solo hay una solución a la vez');
select is((select status::text from public.posts where id = (select id from ids where key = 'pregunta')), 'solved', 'sigue solucionada');
select lives_ok($$select public.set_solution((select id from ids where key = 'pregunta'))$$, 'retira la solución');
select is((select status::text from public.posts where id = (select id from ids where key = 'pregunta')), 'in_conversation', 'sin solución vuelve a en conversación');
select lives_ok($$select public.set_solution((select id from ids where key = 'pregunta'), (select id from ids where key = 'segunda'))$$, 'marca otra vez la respuesta ajena');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000042", "role": "authenticated"}';
select lives_ok($$insert into ids select 'tercera', public.create_reply((select id from ids where key = 'pregunta'), 'Mensaje')$$, 'llega otra respuesta a una pregunta solucionada');
select is((select status::text from public.posts where id = (select id from ids where key = 'pregunta')), 'solved', 'sigue solucionada con respuestas nuevas');
select lives_ok($$select public.delete_reply((select id from ids where key = 'segunda'))$$, 'se elimina la respuesta que era la solución');
select is((select status::text from public.posts where id = (select id from ids where key = 'pregunta')), 'in_conversation', 'se recalcula con las respuestas que quedan');
select ok((select solution_id is null from public.posts where id = (select id from ids where key = 'pregunta')), 'y ya no tiene solución');
select lives_ok($$select public.delete_reply((select id from ids where key = 'tercera'))$$, 'se elimina la última respuesta ajena');
select is((select status::text from public.posts where id = (select id from ids where key = 'pregunta')), 'pending', 'vuelve a pendiente');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000041", "role": "authenticated"}';
select lives_ok($$select public.set_solution((select id from ids where key = 'pregunta'), (select id from ids where key = 'propia'))$$, 'marca su propia respuesta como solución');
select is((select status::text from public.posts where id = (select id from ids where key = 'pregunta')), 'solved', 'una autorrespuesta puede ser la solución');
select lives_ok($$select public.delete_reply((select id from ids where key = 'propia'))$$, 'elimina su respuesta, que era la solución');
select is((select status::text from public.posts where id = (select id from ids where key = 'pregunta')), 'pending', 'sin respuestas ajenas vuelve a pendiente');

-- Eliminar todo
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000042", "role": "authenticated"}';
select lives_ok($$select public.delete_reply((select id from ids where key = 'comentario'))$$, 'se elimina el último mensaje');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000041", "role": "authenticated"}';
select lives_ok($$select public.delete_post((select id from ids where key = 'pregunta'))$$, 'la pregunta se puede eliminar con sus avisos');

-- Borrado directo, como el de las pruebas
reset role;
with q as (insert into posts (author_id, kind, title, body, category_id) select '00000000-0000-4000-8000-000000000041', 'question', 'Prueba directa', 'x', (select id from categories where name = 'Otros') returning id) insert into ids select 'directa', id from q;
with r as (insert into replies (post_id, author_id, body) values ((select id from ids where key = 'directa'), '00000000-0000-4000-8000-000000000042', 'x') returning id) insert into ids select 'r_directa', id from r;
update posts set solution_id = (select id from ids where key = 'r_directa') where id = (select id from ids where key = 'directa');
delete from replies where post_id = (select id from ids where key = 'directa');
select is((select status::text from public.posts where id = (select id from ids where key = 'directa')), 'pending', 'al borrar sus respuestas vuelve a pendiente');

select * from finish();
rollback;

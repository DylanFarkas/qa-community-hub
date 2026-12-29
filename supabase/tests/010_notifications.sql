begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(26);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000a1', 'ana@prueba.invalid', '{"full_name": "Prueba Ana"}'),
  ('00000000-0000-4000-8000-0000000000a2', 'beto@prueba.invalid', '{"full_name": "Prueba Beto"}'),
  ('00000000-0000-4000-8000-0000000000a3', 'admin@prueba.invalid', '{"full_name": "Prueba Admin"}'),
  ('00000000-0000-4000-8000-0000000000a4', 'inactiva@prueba.invalid', '{"full_name": "Prueba Inactiva"}');
update profiles set status = 'active' where id in ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a2');
update profiles set status = 'active', role = 'admin' where id = '00000000-0000-4000-8000-0000000000a3';
update profiles set status = 'inactive' where id = '00000000-0000-4000-8000-0000000000a4';

-- Los identificadores se guardan para usarlos con cualquier rol.
create temp table ids (key text primary key, id bigint);
grant all on ids to public;
with created as (
  insert into posts (author_id, kind, title, body, category_id)
  select author_id::uuid, 'question', title, 'Contenido', (select id from categories where name = 'Otros')
  from (values
    ('00000000-0000-4000-8000-0000000000a1', 'Prueba pregunta'),
    ('00000000-0000-4000-8000-0000000000a4', 'Prueba antigua')
  ) as t (author_id, title)
  returning id, title
)
insert into ids select split_part(title, ' ', 2), id from created;

-- Sin sesión
set local role anon;
select throws_ok($$select id from public.notifications$$, '42501', null, 'sin sesión no se leen avisos');

-- Beto responde a Ana
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000a2", "role": "authenticated"}';
insert into ids select 'respuesta', public.create_reply((select id from ids where key = 'pregunta'), 'Prueba con Postman');
select is_empty('select id from public.notifications', 'quien responde no recibe un aviso de su propia respuesta');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}';
select results_eq($$select user_id::text, kind::text, post_id, reply_id, read_at is null from public.notifications$$, $$select '00000000-0000-4000-8000-0000000000a1', 'answer', (select id from ids where key = 'pregunta'), (select id from ids where key = 'respuesta'), true$$, 'quien preguntó recibe un aviso sin leer de la respuesta');

-- Ana comenta la respuesta de Beto
insert into ids select 'comentario', public.create_reply((select id from ids where key = 'pregunta'), '¿Qué versión?', (select id from ids where key = 'respuesta'));
select is((select count(*) from public.notifications), 1::bigint, 'comentar no avisa a quien comenta');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000a2", "role": "authenticated"}';
select results_eq($$select kind::text, reply_id from public.notifications$$, $$select 'comment', (select id from ids where key = 'comentario')$$, 'el autor de la respuesta recibe un aviso del comentario');

-- El administrador contesta el comentario de Ana, y luego la respuesta de Beto
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000a3", "role": "authenticated"}';
insert into ids select 'anidado', public.create_reply((select id from ids where key = 'pregunta'), 'La 11', (select id from ids where key = 'comentario'));
insert into ids select 'segundo', public.create_reply((select id from ids where key = 'pregunta'), 'Buen dato', (select id from ids where key = 'respuesta'));
select is_empty('select id from public.notifications', 'un administrador no ve los avisos de otras personas');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}';
select results_eq($$select kind::text, reply_id from public.notifications order by id$$, $$select * from (values ('answer', (select id from ids where key = 'respuesta')), ('comment', (select id from ids where key = 'anidado'))) as t$$, 'solo recibe aviso quien escribió el comentario contestado, una vez');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000a2", "role": "authenticated"}';
select results_eq($$select reply_id from public.notifications order by id$$, $$select id from ids where key in ('comentario', 'segundo') order by id$$, 'y cada comentario nuevo da su propio aviso');

-- Lo propio no avisa
insert into ids select 'propio', public.create_reply((select id from ids where key = 'pregunta'), 'Añado algo', (select id from ids where key = 'respuesta'));
select is((select count(*) from public.notifications), 2::bigint, 'comentar la respuesta propia no avisa');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}';
select public.create_reply((select id from ids where key = 'pregunta'), 'Lo resolví');
select is((select count(*) from public.notifications), 2::bigint, 'responder la publicación propia no avisa');

-- Editar no avisa otra vez
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000a2", "role": "authenticated"}';
select public.update_reply((select id from ids where key = 'respuesta'), 'Prueba con Newman');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}';
select is((select count(*) from public.notifications), 2::bigint, 'editar una respuesta no avisa de nuevo');

-- Nadie escribe avisos directo
select throws_ok($$insert into public.notifications (user_id, kind, post_id) values ('00000000-0000-4000-8000-0000000000a2', 'mention', (select id from ids where key = 'pregunta'))$$, '42501', null, 'nadie crea avisos a mano');
select throws_ok($$update public.notifications set read_at = now()$$, '42501', null, 'nadie los cambia directo en la tabla');
select throws_ok($$delete from public.notifications$$, '42501', null, 'nadie los borra directo de la tabla');

-- Cuentas sin acceso
select lives_ok($$select public.create_reply((select id from ids where key = 'antigua'), 'Sigue siendo útil')$$, 'se responde a alguien que ya no está activo');
reset role;
select is_empty($$select 1 from notifications where user_id = '00000000-0000-4000-8000-0000000000a4'$$, 'una cuenta desactivada no acumula avisos');
update profiles set status = 'inactive' where id = '00000000-0000-4000-8000-0000000000a2';
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000a2", "role": "authenticated"}';
select is_empty('select id from public.notifications', 'una cuenta desactivada no ve sus avisos');
reset role;
update profiles set status = 'active' where id = '00000000-0000-4000-8000-0000000000a2';

-- Integridad
select throws_ok($$insert into notifications (user_id, kind, post_id, reply_id) select user_id, 'mention', post_id, reply_id from notifications limit 1$$, '23505', null, 'no puede haber dos avisos del mismo mensaje para una persona');
select lives_ok($$insert into notifications (user_id, kind, post_id) values ('00000000-0000-4000-8000-0000000000a3', 'mention', (select id from ids where key = 'pregunta'))$$, 'una publicación puede avisar de una mención');
select throws_ok($$insert into notifications (user_id, kind, post_id) values ('00000000-0000-4000-8000-0000000000a3', 'mention', (select id from ids where key = 'pregunta'))$$, '23505', null, 'pero solo una vez');
select throws_ok($$insert into notifications (user_id, kind, post_id) values ('00000000-0000-4000-8000-0000000000a2', 'answer', (select id from ids where key = 'pregunta'))$$, '23514', null, 'un aviso de respuesta siempre tiene su mensaje');
select throws_ok($$insert into notifications (user_id, kind, post_id, reply_id) values ('00000000-0000-4000-8000-0000000000a3', 'mention', (select id from ids where key = 'antigua'), (select id from ids where key = 'respuesta'))$$, '23503', null, 'el mensaje y la publicación del aviso coinciden');

-- Eliminar
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000a2", "role": "authenticated"}';
select public.delete_reply((select id from ids where key = 'respuesta'));
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000a1", "role": "authenticated"}';
select results_eq($$select reply_id from public.notifications$$, $$select id from ids where key = 'anidado'$$, 'al eliminar un mensaje desaparece su aviso, y los demás se conservan');
reset role;
select lives_ok($$delete from replies where post_id = (select id from ids where key = 'pregunta')$$, 'el servidor puede borrar un hilo con avisos');
select lives_ok($$delete from posts where id = (select id from ids where key = 'pregunta')$$, 'y la publicación');
select is_empty($$select 1 from notifications where post_id = (select id from ids where key = 'pregunta')$$, 'sin dejar avisos sueltos');

select * from finish();
rollback;

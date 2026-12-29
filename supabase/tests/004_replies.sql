begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(45);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000031', 'ana@prueba.invalid', '{"full_name": "Prueba Ana"}'),
  ('00000000-0000-4000-8000-000000000032', 'beto@prueba.invalid', '{"full_name": "Prueba Beto"}'),
  ('00000000-0000-4000-8000-000000000033', 'admin@prueba.invalid', '{"full_name": "Prueba Admin"}'),
  ('00000000-0000-4000-8000-000000000034', 'pendiente@prueba.invalid', '{"full_name": "Prueba Pendiente"}');
update profiles set status = 'active' where id in ('00000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000032');
update profiles set status = 'active', role = 'admin' where id = '00000000-0000-4000-8000-000000000033';

-- Los identificadores se guardan para usarlos con cualquier rol.
create temp table ids (key text primary key, id bigint);
grant all on ids to public;
with created as (
  insert into posts (author_id, kind, title, body, category_id)
  select '00000000-0000-4000-8000-000000000031', kind::post_kind, title, 'Contenido', (select id from categories where name = 'Otros')
  from (values ('question', 'Prueba pregunta'), ('contribution', 'Prueba aporte')) as t (kind, title)
  returning id, title
)
insert into ids select split_part(title, ' ', 2), id from created;

-- Sin sesión
set local role anon;
select throws_ok($$select id from public.replies$$, '42501', null, 'sin sesión no se leen respuestas');
select throws_ok($$select public.create_reply((select id from ids where key = 'pregunta'), 'Hola')$$, '42501', null, 'sin sesión no se responde');

-- Beto responde y Ana comenta
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000032", "role": "authenticated"}';
select lives_ok($$insert into ids select 'respuesta', public.create_reply((select id from ids where key = 'pregunta'), 'Prueba con Postman')$$, 'una cuenta activa responde una publicación ajena');
select results_eq($$select author_id::text, parent_id, body, edited_at is null from public.replies where id = (select id from ids where key = 'respuesta')$$, $$values ('00000000-0000-4000-8000-000000000032', null::bigint, 'Prueba con Postman', true)$$, 'queda a nombre de quien responde, en el primer nivel');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000031", "role": "authenticated"}';
select lives_ok($$insert into ids select 'comentario', public.create_reply((select id from ids where key = 'pregunta'), '¿Con qué versión?', (select id from ids where key = 'respuesta'))$$, 'se comenta una respuesta');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000032", "role": "authenticated"}';
select lives_ok($$insert into ids select 'anidado', public.create_reply((select id from ids where key = 'pregunta'), 'Con la 11', (select id from ids where key = 'comentario'))$$, 'se responde un comentario');
select results_eq($$select parent_id, post_id from public.replies where id = (select id from ids where key = 'anidado')$$, $$select (select id from ids where key = 'comentario'), (select id from ids where key = 'pregunta')$$, 'conserva a qué comentario responde');

-- Integridad
select throws_ok($$select public.create_reply((select id from ids where key = 'aporte'), 'Cruzado', (select id from ids where key = 'respuesta'))$$, 'P0002', null, 'no se comenta un mensaje de otra publicación');
select throws_ok($$select public.create_reply(-1, 'Hola')$$, 'P0002', null, 'no se responde una publicación que no existe');
select throws_ok($$select public.create_reply((select id from ids where key = 'pregunta'), E' \n ')$$, '23514', null, 'la respuesta no puede estar en blanco');
select throws_ok($$select public.create_reply((select id from ids where key = 'pregunta'), null)$$, '23514', null, 'la respuesta no puede estar vacía');
select throws_ok($$select public.create_reply((select id from ids where key = 'pregunta'), repeat('a', 10001))$$, '23514', null, 'la respuesta tiene un máximo');
select throws_ok($$insert into public.replies (post_id, author_id, body) values ((select id from ids where key = 'pregunta'), '00000000-0000-4000-8000-000000000031', 'Suplantada')$$, '42501', null, 'no se escribe directo en la tabla');
select throws_ok($$update public.replies set body = 'x' where id = (select id from ids where key = 'respuesta')$$, '42501', null, 'no se edita directo en la tabla');
select throws_ok($$delete from public.replies where id = (select id from ids where key = 'respuesta')$$, '42501', null, 'no se borra directo de la tabla');
select throws_ok($$select updated_at from public.replies$$, '42501', null, 'las columnas internas no se leen');
reset role;
select throws_ok($$insert into replies (post_id, parent_id, author_id, body) values ((select id from ids where key = 'aporte'), (select id from ids where key = 'respuesta'), '00000000-0000-4000-8000-000000000031', 'x')$$, '23503', null, 'ni el servidor puede mezclar hilos de dos publicaciones');
select throws_ok($$update replies set parent_id = (select id from ids where key = 'anidado') where id = (select id from ids where key = 'comentario')$$, '23514', null, 'un hilo no puede formar un ciclo');

-- Nadie toca lo ajeno
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000031", "role": "authenticated"}';
select throws_ok($$select public.update_reply((select id from ids where key = 'respuesta'), 'Cambiada')$$, 'P0002', null, 'nadie edita la respuesta de otra persona');
select throws_ok($$select public.delete_reply((select id from ids where key = 'respuesta'))$$, 'P0002', null, 'ni quien preguntó elimina la respuesta de otra persona');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000033", "role": "authenticated"}';
select throws_ok($$select public.update_reply((select id from ids where key = 'respuesta'), 'Cambiada')$$, 'P0002', null, 'ni un administrador edita lo que escribió otra persona');

-- Una cuenta pendiente no ve ni responde nada
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000034", "role": "authenticated"}';
select is_empty('select id from public.replies', 'una cuenta pendiente no ve respuestas');
select throws_ok($$select public.create_reply((select id from ids where key = 'pregunta'), 'Hola')$$, '42501', null, 'una cuenta pendiente no responde');

-- Editar y eliminar lo propio
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000032", "role": "authenticated"}';
select lives_ok($$select public.update_reply((select id from ids where key = 'respuesta'), 'Prueba con Postman')$$, 'guarda sin cambios');
select ok((select edited_at is null from public.replies where id = (select id from ids where key = 'respuesta')), 'guardar sin cambios no la marca como editada');
select lives_ok($$select public.update_reply((select id from ids where key = 'respuesta'), 'Prueba con Newman')$$, 'el autor edita su respuesta');
select ok((select edited_at is not null and body = 'Prueba con Newman' from public.replies where id = (select id from ids where key = 'respuesta')), 'el cambio se guarda y la marca como editada');
select throws_ok($$select public.update_reply((select id from ids where key = 'respuesta'), '')$$, '23514', null, 'no puede dejarla vacía');
select lives_ok($$select public.delete_reply((select id from ids where key = 'respuesta'))$$, 'el autor elimina su respuesta');
select ok((select body is null and deleted_at is not null from public.replies where id = (select id from ids where key = 'respuesta')), 'se borra el texto y queda el aviso');
select is((select count(*) from public.replies where post_id = (select id from ids where key = 'pregunta')), 3::bigint, 'los comentarios que colgaban de ella se conservan');
select throws_ok($$select public.update_reply((select id from ids where key = 'respuesta'), 'Vuelve')$$, 'P0002', null, 'una respuesta eliminada no se edita');
select throws_ok($$select public.delete_reply((select id from ids where key = 'respuesta'))$$, 'P0002', null, 'una respuesta eliminada no se elimina otra vez');
select throws_ok($$select public.create_reply((select id from ids where key = 'pregunta'), 'Tarde', (select id from ids where key = 'respuesta'))$$, 'P0002', null, 'no se comenta un mensaje eliminado');
select lives_ok($$select public.create_reply((select id from ids where key = 'pregunta'), 'Sigo aquí', (select id from ids where key = 'comentario'))$$, 'el resto del hilo sigue abierto');

-- Eliminar una publicación con respuestas
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000031", "role": "authenticated"}';
select throws_ok($$select public.delete_post((select id from ids where key = 'pregunta'))$$, 'P0001', null, 'el autor no elimina una pregunta con respuestas');
select lives_ok($$insert into ids select 'propia', public.create_reply((select id from ids where key = 'aporte'), 'Añado un dato')$$, 'el autor responde su propio aporte');
select throws_ok($$select public.delete_post((select id from ids where key = 'aporte'))$$, 'P0001', null, 'el autor no elimina un aporte con respuestas');
select lives_ok($$insert into ids select 'hija', public.create_reply((select id from ids where key = 'aporte'), 'Otro dato', (select id from ids where key = 'propia'))$$, 'y comenta su respuesta');
select lives_ok($$select public.delete_reply((select id from ids where key = 'propia')), public.delete_reply((select id from ids where key = 'hija'))$$, 'elimina sus dos mensajes');
select lives_ok($$select public.delete_post((select id from ids where key = 'aporte'))$$, 'si solo quedan avisos, sí puede eliminarla');
select is_empty($$select 1 from public.replies where post_id = (select id from ids where key = 'aporte')$$, 'los avisos se van con la publicación');

-- Una cuenta desactivada conserva lo que escribió, pero no lo cambia
reset role;
update profiles set status = 'inactive' where id = '00000000-0000-4000-8000-000000000031';
set local role authenticated;
select throws_ok($$select public.delete_reply((select id from ids where key = 'comentario'))$$, '42501', null, 'una cuenta desactivada no elimina mensajes');
select throws_ok($$select public.update_reply((select id from ids where key = 'comentario'), 'x')$$, '42501', null, 'una cuenta desactivada no edita mensajes');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000032", "role": "authenticated"}';
select is((select body from public.replies where id = (select id from ids where key = 'comentario')), '¿Con qué versión?', 'lo que escribió sigue visible para el equipo');
reset role;

select * from finish();
rollback;

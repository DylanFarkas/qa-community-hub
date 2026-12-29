begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(37);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000161', 'admin@prueba.invalid', '{"full_name": "Prueba Admin"}'),
  ('00000000-0000-4000-8000-000000000162', 'ana@prueba.invalid', '{"full_name": "Prueba Ana"}'),
  ('00000000-0000-4000-8000-000000000163', 'beto@prueba.invalid', '{"full_name": "Prueba Beto"}');
update profiles set status = 'active' where id in ('00000000-0000-4000-8000-000000000161', '00000000-0000-4000-8000-000000000162', '00000000-0000-4000-8000-000000000163');
update profiles set role = 'admin' where id = '00000000-0000-4000-8000-000000000161';
update profiles set avatar_path = '00000000-0000-4000-8000-000000000162/foto' where id = '00000000-0000-4000-8000-000000000162';

create temp table ids (key text primary key, id bigint);
grant all on ids to public;

-- Ana pregunta; Beto responde y Ana comenta esa respuesta
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000162", "role": "authenticated"}';
insert into ids select 'pregunta', public.create_post('question', 'Prueba de moderación', 'Contenido', (select id from public.categories where name = 'Otros'));
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000163", "role": "authenticated"}';
insert into ids select 'respuesta', public.create_reply((select id from ids where key = 'pregunta'), 'Con datos de un cliente');
insert into ids select 'segunda', public.create_reply((select id from ids where key = 'pregunta'), 'Otra respuesta');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000162", "role": "authenticated"}';
insert into ids select 'comentario', public.create_reply((select id from ids where key = 'pregunta'), 'Un comentario', (select id from ids where key = 'respuesta'));
select public.set_solution((select id from ids where key = 'pregunta'), (select id from ids where key = 'respuesta'));
reset role;
insert into attachments (post_id, path, name, mime_type, size) values ((select id from ids where key = 'pregunta'), 'x/uno', 'uno.txt', 'text/plain', 1);
insert into attachments (reply_id, path, name, mime_type, size) values ((select id from ids where key = 'respuesta'), 'x/dos', 'dos.txt', 'text/plain', 1);
select throws_ok($$update replies set is_moderated = true where id = (select id from ids where key = 'segunda')$$, '23514', null, 'solo se marca como retirado lo que se borró');

-- Sin sesión e integrante
set local role anon;
select throws_ok($$select public.moderate_post(1, 'Un motivo')$$, '42501', null, 'sin sesión no se modera');
select throws_ok('select id from public.moderation_actions', '42501', null, 'sin sesión no se lee el historial');
set local role authenticated;
select throws_ok($$select public.moderate_post((select id from ids where key = 'pregunta'), 'Un motivo')$$, '42501', null, 'un integrante no retira publicaciones, ni la suya');
select throws_ok($$select public.moderate_reply((select id from ids where key = 'respuesta'), 'Un motivo')$$, '42501', null, 'un integrante no retira mensajes');
select throws_ok($$select public.moderate_avatar('00000000-0000-4000-8000-000000000163', 'Un motivo')$$, '42501', null, 'un integrante no retira fotografías');
select throws_ok($$insert into public.moderation_actions (target, author_id, reason) values ('post', '00000000-0000-4000-8000-000000000163', 'Un motivo')$$, '42501', null, 'nadie escribe en el historial por su cuenta');
select throws_ok($$select private.record_moderation('post', '00000000-0000-4000-8000-000000000163', null, null, 'Un motivo')$$, '42501', null, 'la función interna no se puede llamar');

-- Retirar una respuesta
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000161", "role": "authenticated"}';
select throws_ok($$select public.moderate_reply((select id from ids where key = 'respuesta'), '  no  ')$$, '23514', null, 'el motivo no puede ser tan corto');
select throws_ok($$select public.moderate_reply((select id from ids where key = 'respuesta'), null)$$, '23502', null, 'el motivo es obligatorio');
select isnt((select body from public.replies where id = (select id from ids where key = 'respuesta')), null, 'sin motivo no se retira nada');
select lives_ok($$select public.moderate_reply((select id from ids where key = 'respuesta'), E' Tiene datos de un cliente.\n')$$, 'un administrador retira una respuesta');
select results_eq($$select body, deleted_at is not null, is_moderated from public.replies where id = (select id from ids where key = 'respuesta')$$, $$values (null::text, true, true)$$, 'se borra el texto y queda el aviso');
select is_empty($$select id from public.attachments where reply_id = (select id from ids where key = 'respuesta')$$, 'se quitan sus archivos');
select results_eq($$select status::text, solution_id from public.posts where id = (select id from ids where key = 'pregunta')$$, $$values ('in_conversation', null::bigint)$$, 'deja de ser la solución');
select results_eq($$select target::text, author_id, moderator_id, post_id, reason from public.moderation_actions where author_id = '00000000-0000-4000-8000-000000000163'$$, $$select 'answer', '00000000-0000-4000-8000-000000000163'::uuid, '00000000-0000-4000-8000-000000000161'::uuid, id, 'Tiene datos de un cliente.' from ids where key = 'pregunta'$$, 'queda constancia, con el motivo');
select throws_ok($$select public.moderate_reply((select id from ids where key = 'respuesta'), 'Otro motivo')$$, 'P0002', null, 'no se retira dos veces');
select isnt((select body from public.replies where id = (select id from ids where key = 'comentario')), null, 'los comentarios se conservan');

-- El autor recibe el motivo; los demás, no
select is_empty('select id from public.notifications', 'quien modera no recibe un aviso');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000163", "role": "authenticated"}';
select results_eq($$select n.kind::text, m.reason from public.notifications n join public.moderation_actions m on m.id = n.moderation_id$$, $$values ('moderation', 'Tiene datos de un cliente.')$$, 'su autor recibe el motivo');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000162", "role": "authenticated"}';
select is_empty('select id from public.moderation_actions', 'los demás no ven el motivo');
select is_empty($$select id from public.notifications where kind = 'moderation'$$, 'ni reciben un aviso');
select results_eq($$select is_moderated from public.replies where id = (select id from ids where key = 'respuesta')$$, $$values (true)$$, 'pero saben que la retiró un administrador');

-- Retirar un comentario
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000161", "role": "authenticated"}';
select lives_ok($$select public.moderate_reply((select id from ids where key = 'comentario'), 'Fuera de lugar')$$, 'un administrador retira un comentario');
select is((select target::text from public.moderation_actions where author_id = '00000000-0000-4000-8000-000000000162'), 'comment', 'consta como comentario');

-- Retirar una fotografía
select throws_ok($$select public.moderate_avatar('00000000-0000-4000-8000-000000000163', 'Un motivo')$$, 'P0002', null, 'no se retira una fotografía que no existe');
select lives_ok($$select public.moderate_avatar('00000000-0000-4000-8000-000000000162', 'No es una foto suya')$$, 'un administrador retira una fotografía');
select is((select avatar_path from public.profiles where id = '00000000-0000-4000-8000-000000000162'), null, 'el perfil queda sin fotografía');

-- Retirar una publicación con respuestas
select throws_ok($$select public.moderate_post(-1, 'Un motivo')$$, 'P0002', null, 'no se retira una publicación que no existe');
select lives_ok($$select public.moderate_post((select id from ids where key = 'pregunta'), 'Incumple las reglas')$$, 'un administrador retira una publicación, aunque tenga respuestas');
select is_empty($$select id from public.posts where id = (select id from ids where key = 'pregunta')$$, 'la publicación desaparece');
select is_empty($$select id from public.replies where post_id = (select id from ids where key = 'pregunta')$$, 'y su hilo también');
select is((select count(*) from public.moderation_actions where author_id in ('00000000-0000-4000-8000-000000000162', '00000000-0000-4000-8000-000000000163')), 4::bigint, 'el historial se conserva');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000162", "role": "authenticated"}';
select results_eq($$select m.target::text from public.notifications n join public.moderation_actions m on m.id = n.moderation_id order by n.id$$, array['comment', 'photo', 'post'], 'su autora recibe un aviso por cada una');

-- Archivos por borrar, y avisos mal formados
reset role;
select set_eq($$select path from private.discarded_files where path in ('x/uno', 'x/dos', '00000000-0000-4000-8000-000000000162/foto')$$, array['x/uno', 'x/dos', '00000000-0000-4000-8000-000000000162/foto'], 'todos los archivos retirados se borrarán');
select throws_ok($$insert into notifications (user_id, kind) values ('00000000-0000-4000-8000-000000000162', 'moderation')$$, '23514', null, 'un aviso de moderación siempre tiene su motivo');
select throws_ok($$insert into notifications (user_id, kind) values ('00000000-0000-4000-8000-000000000162', 'mention')$$, '23514', null, 'los demás siempre tienen publicación');

select * from finish();
rollback;

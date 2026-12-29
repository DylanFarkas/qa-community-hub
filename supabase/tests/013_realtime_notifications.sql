begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(9);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000d1', 'ana@prueba.invalid', '{"full_name": "Prueba Ana"}'),
  ('00000000-0000-4000-8000-0000000000d2', 'beto@prueba.invalid', '{"full_name": "Prueba Beto"}');
update profiles set status = 'active' where id in ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-0000000000d2');
insert into posts (author_id, kind, title, body, category_id)
values ('00000000-0000-4000-8000-0000000000d1', 'question', 'Prueba en vivo', 'Contenido', (select id from categories where name = 'Otros'));
insert into replies (post_id, author_id, body)
select id, '00000000-0000-4000-8000-0000000000d2', 'Texto reservado' from posts where title = 'Prueba en vivo';

select results_eq(
  $$select event, private, extension from realtime.messages where topic = 'notifications:00000000-0000-4000-8000-0000000000d1'$$,
  $$values ('created', true, 'broadcast')$$,
  'cada aviso se anuncia una vez, en el canal privado de quien lo recibe');
select is_empty($$select 1 from realtime.messages where topic = 'notifications:00000000-0000-4000-8000-0000000000d2'$$, 'y en ningún otro');
select is_empty($$select 1 from realtime.messages where topic like 'notifications:00000000-0000-4000-8000-0000000000d%' and payload - 'id' <> '{}'$$, 'el anuncio no lleva contenido');

-- Realtime consulta esta tabla con la cuenta y el canal de quien se conecta.
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000d1", "role": "authenticated"}';
set local realtime.topic = 'notifications:00000000-0000-4000-8000-0000000000d1';
select isnt_empty('select 1 from realtime.messages', 'cada persona escucha su canal');
select throws_ok($$insert into realtime.messages (topic, extension, event, payload, private) values ('notifications:00000000-0000-4000-8000-0000000000d1', 'broadcast', 'created', '{}', true)$$, '42501', null, 'nadie anuncia nada desde el navegador');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000d2", "role": "authenticated"}';
select is_empty('select 1 from realtime.messages', 'nadie escucha el canal de otra persona');
set local role anon;
select is_empty('select 1 from realtime.messages', 'sin sesión no se escucha nada');
reset role;
update profiles set status = 'inactive' where id = '00000000-0000-4000-8000-0000000000d1';
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000d1", "role": "authenticated"}';
select is_empty('select 1 from realtime.messages', 'una cuenta desactivada tampoco');
reset role;

select has_trigger('public', 'notifications', 'broadcast_notification', 'el anuncio sale de la tabla de avisos');

select * from finish();
rollback;

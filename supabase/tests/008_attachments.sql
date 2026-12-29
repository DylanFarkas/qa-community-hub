begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(52);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000071', 'ana@prueba.invalid', '{"full_name": "Prueba Ana"}'),
  ('00000000-0000-4000-8000-000000000072', 'beto@prueba.invalid', '{"full_name": "Prueba Beto"}'),
  ('00000000-0000-4000-8000-000000000073', 'pendiente@prueba.invalid', '{"full_name": "Prueba Pendiente"}');
update profiles set status = 'active' where id in ('00000000-0000-4000-8000-000000000071', '00000000-0000-4000-8000-000000000072');

create temp table ids (key text primary key, id bigint);
grant all on ids to public;

select results_eq($$select public, file_size_limit from storage.buckets where id = 'attachments'$$, $$values (false, 10485760::bigint)$$, 'el bucket es privado y admite hasta 10 MB');
select ok((select not allowed_mime_types && array['text/html', 'image/svg+xml', '*/*', 'image/*'] from storage.buckets where id = 'attachments'), 'no admite archivos que ejecuten código');

-- Subir
set local role anon;
select throws_ok($$insert into storage.objects (bucket_id, name, owner_id, metadata) values ('attachments', '00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000071', '{"size": 1000, "mimetype": "image/webp"}')$$, '42501', null, 'sin sesión no se sube');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000073", "role": "authenticated"}';
select throws_ok($$insert into storage.objects (bucket_id, name, owner_id, metadata) values ('attachments', '00000000-0000-4000-8000-000000000073/00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000073', '{"size": 1000, "mimetype": "image/webp"}')$$, '42501', null, 'una cuenta pendiente no sube');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000071", "role": "authenticated"}';
select lives_ok($$insert into storage.objects (bucket_id, name, owner_id, metadata) values ('attachments', '00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000071', '{"size": 1000, "mimetype": "image/webp"}')$$, 'una cuenta activa sube a su carpeta');
select lives_ok($$insert into storage.objects (bucket_id, name, owner_id, metadata) values ('attachments', '00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000002', '00000000-0000-4000-8000-000000000071', '{"size": 2000, "mimetype": "application/pdf"}')$$, 'y puede subir varios (2)');
select lives_ok($$insert into storage.objects (bucket_id, name, owner_id, metadata) values ('attachments', '00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000003', '00000000-0000-4000-8000-000000000071', '{"size": 2000, "mimetype": "application/pdf"}')$$, 'y puede subir varios (3)');
select lives_ok($$insert into storage.objects (bucket_id, name, owner_id, metadata) values ('attachments', '00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000004', '00000000-0000-4000-8000-000000000071', '{"size": 2000, "mimetype": "application/pdf"}')$$, 'y puede subir varios (4)');
select throws_ok($$insert into storage.objects (bucket_id, name, owner_id, metadata) values ('attachments', '00000000-0000-4000-8000-000000000072/00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000071', '{"size": 1000, "mimetype": "image/webp"}')$$, '42501', null, 'nadie sube a la carpeta de otra persona');
select throws_ok($$insert into storage.objects (bucket_id, name, owner_id, metadata) values ('attachments', '00000000-0000-4000-8000-000000000071/foto.png', '00000000-0000-4000-8000-000000000071', '{"size": 1000, "mimetype": "image/webp"}')$$, '42501', null, 'el nombre en el almacenamiento es siempre un identificador');
select throws_ok($$insert into storage.objects (bucket_id, name, owner_id, metadata) values ('attachments', '00000000-0000-4000-8000-000000000071/x/00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000071', '{"size": 1000, "mimetype": "image/webp"}')$$, '42501', null, 'no se crean subcarpetas');
select is_empty('select name from storage.objects', 'lo que no se ha publicado no se puede leer');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000072", "role": "authenticated"}';
select lives_ok($$insert into storage.objects (bucket_id, name, owner_id, metadata) values ('attachments', '00000000-0000-4000-8000-000000000072/00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000072', '{"size": 1000, "mimetype": "image/webp"}')$$, 'otra persona sube el suyo');

-- Publicar con archivos
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000071", "role": "authenticated"}';
select lives_ok($$insert into ids select 'pregunta', public.create_post('question', 'Con archivos', 'Contenido', (select id from public.categories where name = 'Otros'), files => '[{"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000002", "name": "Informe ñ.pdf"}, {"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000001", "name": "captura.webp"}]')$$, 'publica con archivos');
select results_eq($$select name, mime_type, size from public.attachments order by id$$, $$values ('Informe ñ.pdf', 'application/pdf', 2000::bigint), ('captura.webp', 'image/webp', 1000::bigint)$$, 'conserva el orden, y el tipo y el tamaño reales');
select throws_ok($$select public.create_post('question', 'Con archivos', 'Contenido', (select id from public.categories where name = 'Otros'), files => '[{"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000001", "name": "a"}]')$$, '23505', null, 'un archivo no se usa en dos publicaciones');
select throws_ok($$select public.create_post('question', 'Con archivos', 'Contenido', (select id from public.categories where name = 'Otros'), files => '[{"path": "00000000-0000-4000-8000-000000000072/00000000-0000-4000-9000-000000000001", "name": "a"}]')$$, '22023', null, 'nadie usa el archivo de otra persona');
select throws_ok($$select public.create_post('question', 'Con archivos', 'Contenido', (select id from public.categories where name = 'Otros'), files => '[{"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000009", "name": "a"}]')$$, '22023', null, 'ni uno que no existe');
select throws_ok($$select public.create_post('question', 'Con archivos', 'Contenido', (select id from public.categories where name = 'Otros'), files => '[{"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000003", "name": "a"}, {"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000003", "name": "b"}]')$$, '23505', null, 'ni el mismo dos veces');
select throws_ok($$select public.create_post('question', 'Con archivos', 'Contenido', (select id from public.categories where name = 'Otros'), files => '[{"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000001", "name": "a"}, {"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000002", "name": "a"}, {"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000003", "name": "a"}, {"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000004", "name": "a"}, {"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000005", "name": "a"}, {"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000006", "name": "a"}]')$$, '22023', null, 'máximo cinco');
select throws_ok($$select public.create_post('question', 'Con archivos', 'Contenido', (select id from public.categories where name = 'Otros'), files => '{}')$$, '22023', null, 'la lista debe ser una lista');
select throws_ok($$select public.create_post('question', 'Con archivos', 'Contenido', (select id from public.categories where name = 'Otros'), files => null)$$, '22023', null, 'ni puede faltar al publicar');
select throws_ok($$select public.create_post('question', 'Con archivos', 'Contenido', (select id from public.categories where name = 'Otros'), files => '[{"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000003", "name": ""}]')$$, '23514', null, 'el nombre no puede estar vacío');
select throws_ok($$select public.create_post('question', 'Con archivos', 'Contenido', (select id from public.categories where name = 'Otros'), files => '[{"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000003", "name": "a\u202Egpj.zip"}]')$$, '23514', null, 'ni disfrazar su extensión');
select throws_ok($$select public.create_post('question', 'Con archivos', 'Contenido', (select id from public.categories where name = 'Otros'), files => '[{"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000003"}]')$$, '23502', null, 'ni faltar');
select throws_ok($$insert into public.attachments (post_id, path, name, mime_type, size) values ((select id from ids where key = 'pregunta'), 'x', 'x', 'x', 1)$$, '42501', null, 'los adjuntos no se escriben desde la API');
select throws_ok('delete from public.attachments', '42501', null, 'ni se borran');

-- Leer
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000072", "role": "authenticated"}';
select is((select count(*) from storage.objects), 2::bigint, 'el equipo lee los archivos publicados, y solo esos');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000073", "role": "authenticated"}';
select is_empty('select name from storage.objects', 'una cuenta pendiente no lee archivos');
select is_empty('select id from public.attachments', 'ni sabe que existen');

-- Editar
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000071", "role": "authenticated"}';
select lives_ok($$select public.update_post((select id from ids where key = 'pregunta'), 'Con archivos', 'Contenido', (select id from public.categories where name = 'Otros'))$$, 'editar sin mencionar los archivos');
select is((select count(*) from public.attachments), 2::bigint, 'los conserva');
select lives_ok($$select public.update_post((select id from ids where key = 'pregunta'), 'Con archivos', 'Contenido', (select id from public.categories where name = 'Otros'), files => '[{"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000002", "name": "Informe ñ.pdf"}, {"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000001", "name": "captura.webp"}]')$$, 'guardar con los mismos');
select ok((select edited_at is null from public.posts where id = (select id from ids where key = 'pregunta')), 'no la marca como editada');
select lives_ok($$select public.update_post((select id from ids where key = 'pregunta'), 'Con archivos', 'Contenido', (select id from public.categories where name = 'Otros'), files => '[{"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000002", "name": "Informe ñ.pdf"}, {"path": "00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000003", "name": "otro.pdf"}]')$$, 'cambia un archivo por otro');
select set_eq('select name from public.attachments', array['Informe ñ.pdf', 'otro.pdf'], 'quedan los elegidos');
select ok((select edited_at is not null from public.posts where id = (select id from ids where key = 'pregunta')), 'y la marca como editada');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000072", "role": "authenticated"}';
select throws_ok($$select public.update_post((select id from ids where key = 'pregunta'), 'Con archivos', 'Contenido', (select id from public.categories where name = 'Otros'), files => '[]')$$, 'P0002', null, 'nadie cambia los archivos de otra persona');

-- Mensajes
select lives_ok($$insert into ids select 'respuesta', public.create_reply((select id from ids where key = 'pregunta'), 'Mira', files => '[{"path": "00000000-0000-4000-8000-000000000072/00000000-0000-4000-9000-000000000001", "name": "solución.webp"}]')$$, 'responde con un archivo');
select lives_ok($$select public.update_reply((select id from ids where key = 'respuesta'), 'Mira esto')$$, 'editar el texto');
select is((select count(*) from public.attachments where reply_id = (select id from ids where key = 'respuesta')), 1::bigint, 'conserva el archivo');
select lives_ok($$select public.delete_reply((select id from ids where key = 'respuesta'))$$, 'elimina el mensaje');
select is_empty($$select id from public.attachments where reply_id = (select id from ids where key = 'respuesta')$$, 'y con él, su archivo');
select is_empty($$select name from storage.objects where name = '00000000-0000-4000-8000-000000000072/00000000-0000-4000-9000-000000000001'$$, 'que ya nadie puede leer');

-- Limpieza
select throws_ok($$select public.list_unused_files()$$, '42501', null, 'solo el servidor consulta qué borrar');
set local role service_role;
select set_eq('select public.list_unused_files()', array['00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000072/00000000-0000-4000-9000-000000000001'], 'se borra lo descartado, no lo recién subido');
reset role;
update storage.objects set created_at = now() - interval '2 days';
set local role service_role;
select set_eq('select public.list_unused_files()', array['00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000072/00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000004'], 'después de un día, también lo que no se publicó');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000071", "role": "authenticated"}';
select lives_ok($$select public.delete_post((select id from ids where key = 'pregunta'))$$, 'elimina la publicación');
set local role service_role;
select is((select count(*) from public.list_unused_files()), 5::bigint, 'y sus archivos quedan para borrar');

-- Topes
reset role;
insert into storage.objects (bucket_id, name, owner_id, metadata) select 'attachments', '00000000-0000-4000-8000-000000000071/' || gen_random_uuid(), '00000000-0000-4000-8000-000000000071', '{"size": 1}' from generate_series(1, 16);
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000071", "role": "authenticated"}';
select throws_ok($$insert into storage.objects (bucket_id, name, owner_id, metadata) values ('attachments', '00000000-0000-4000-8000-000000000071/00000000-0000-4000-9000-000000000050', '00000000-0000-4000-8000-000000000071', '{"size": 1000, "mimetype": "image/webp"}')$$, '42501', null, 'máximo 20 archivos sin publicar por persona');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000072", "role": "authenticated"}';
select lives_ok($$insert into storage.objects (bucket_id, name, owner_id, metadata) values ('attachments', '00000000-0000-4000-8000-000000000072/00000000-0000-4000-9000-000000000051', '00000000-0000-4000-8000-000000000072', '{"size": 1000, "mimetype": "image/webp"}')$$, 'sin afectar a las demás');
reset role;
insert into storage.objects (bucket_id, name, owner_id, metadata) values ('attachments', '00000000-0000-4000-8000-000000000072/00000000-0000-4000-9000-000000000052', '00000000-0000-4000-8000-000000000072', '{"size": 838860800, "mimetype": "image/webp"}');
set local role authenticated;
select throws_ok($$insert into storage.objects (bucket_id, name, owner_id, metadata) values ('attachments', '00000000-0000-4000-8000-000000000072/00000000-0000-4000-9000-000000000053', '00000000-0000-4000-8000-000000000072', '{"size": 1000, "mimetype": "image/webp"}')$$, '42501', null, 'al llegar a 800 MB no se sube nada más');
reset role;

select * from finish();
rollback;

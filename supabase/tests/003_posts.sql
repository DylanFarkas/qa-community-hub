begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(44);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000021', 'ana@prueba.invalid', '{"full_name": "Prueba Ana"}'),
  ('00000000-0000-4000-8000-000000000022', 'beto@prueba.invalid', '{"full_name": "Prueba Beto"}'),
  ('00000000-0000-4000-8000-000000000023', 'admin@prueba.invalid', '{"full_name": "Prueba Admin"}'),
  ('00000000-0000-4000-8000-000000000024', 'pendiente@prueba.invalid', '{"full_name": "Prueba Pendiente"}');
update profiles set status = 'active' where id in ('00000000-0000-4000-8000-000000000021', '00000000-0000-4000-8000-000000000022');
update profiles set status = 'active', role = 'admin' where id = '00000000-0000-4000-8000-000000000023';

insert into categories (name, position, is_active) values ('Prueba Vigente', 1, true), ('Prueba Retirada', 2, false);

-- Los identificadores se guardan para usarlos con cualquier rol.
create temp table ids (key text primary key, id bigint);
grant all on ids to public;
insert into ids
  select 'vigente', id from categories where name = 'Prueba Vigente'
  union all select 'retirada', id from categories where name = 'Prueba Retirada'
  union all select 'otros', id from categories where name = 'Otros';

select is((select count(*) from categories where name not like 'Prueba %'), 8::bigint, 'existen las 8 categorías iniciales');
select is((select name from categories where name not like 'Prueba %' order by position desc limit 1), 'Otros', 'la categoría Otros va al final');
select throws_ok($$insert into categories (name, position) values ('AUTOMATIZACIÓN', 5)$$, '23505', null, 'no hay dos categorías con el mismo nombre');

-- Sin sesión
set local role anon;
select throws_ok('select id from public.posts', '42501', null, 'sin sesión no se leen publicaciones');
select throws_ok('select id from public.categories', '42501', null, 'sin sesión no se leen categorías');
select throws_ok($$select public.create_post('question', 'Una pregunta', 'Contenido', (select id from ids where key = 'vigente'))$$, '42501', null, 'sin sesión no se publica');

-- Ana publica
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000021", "role": "authenticated"}';
select lives_ok($$insert into ids select 'pregunta', public.create_post('question', 'Una pregunta de prueba', 'Contenido', (select id from ids where key = 'vigente'), array['#Automatización', 'automatizacion', ' API  REST ', 'C#', 'c++', ''])$$, 'una cuenta activa publica una pregunta');
select results_eq($$select author_id::text, kind::text, edited_at is null from public.posts where id = (select id from ids where key = 'pregunta')$$, $$values ('00000000-0000-4000-8000-000000000021', 'question', true)$$, 'queda a nombre de quien la publica y sin marca de edición');
select set_eq($$select t.name from public.post_tags pt join public.tags t on t.id = pt.tag_id where pt.post_id = (select id from ids where key = 'pregunta')$$, array['automatización', 'api-rest', 'c#', 'c++'], 'las etiquetas se limpian y no se repiten con y sin tilde');
select lives_ok($$insert into ids select 'aporte', public.create_post('contribution', 'Un aporte de prueba 👩‍💻', 'Contenido', (select id from ids where key = 'vigente'))$$, 'publica un aporte sin etiquetas y con emojis en el título');

-- Validaciones
select throws_ok($$select public.create_post('question', 'Hola', 'Contenido', (select id from ids where key = 'vigente'))$$, '23514', null, 'el título tiene un mínimo');
select throws_ok($$select public.create_post('question', repeat('a', 151), 'Contenido', (select id from ids where key = 'vigente'))$$, '23514', null, 'el título tiene un máximo');
select throws_ok($$select public.create_post('question', E'Una\u202Epregunta', 'Contenido', (select id from ids where key = 'vigente'))$$, '23514', null, 'el título no admite caracteres que invierten el texto');
select throws_ok($$select public.create_post('question', E'\u200D\u200D\u200D\u200D\u200D', 'Contenido', (select id from ids where key = 'vigente'))$$, '23514', null, 'el título no puede ser invisible');
select throws_ok($$select public.create_post('question', 'Una pregunta', E' \n\t ', (select id from ids where key = 'vigente'))$$, '23514', null, 'el contenido no puede estar en blanco');
select throws_ok($$select public.create_post('question', 'Una pregunta', repeat('a', 20001), (select id from ids where key = 'vigente'))$$, '23514', null, 'el contenido tiene un máximo');
select throws_ok($$select public.create_post('question', 'Una pregunta', 'Contenido', (select id from ids where key = 'retirada'))$$, '22023', null, 'no se publica en una categoría desactivada');
select throws_ok($$select public.create_post('question', 'Una pregunta', 'Contenido', null)$$, '22023', null, 'la categoría es obligatoria');
select throws_ok($$select public.create_post('question', 'Una pregunta', 'Contenido', (select id from ids where key = 'vigente'), array['a','b','c','d','e','f'])$$, '22023', null, 'hay un máximo de 5 etiquetas');
select throws_ok($$select public.create_post('question', 'Una pregunta', 'Contenido', (select id from ids where key = 'vigente'), array['<script>'])$$, '23514', null, 'una etiqueta no admite símbolos extraños');
select throws_ok($$select public.create_post('question', 'Una pregunta', 'Contenido', (select id from ids where key = 'vigente'), array[repeat('a', 31)])$$, '23514', null, 'una etiqueta tiene un máximo');
select is((select count(*) from public.posts where author_id = '00000000-0000-4000-8000-000000000021'), 2::bigint, 'lo rechazado no deja nada guardado');

-- Escribir en las tablas sin pasar por las funciones
select throws_ok($$insert into public.posts (author_id, kind, title, body, category_id) values ('00000000-0000-4000-8000-000000000022', 'question', 'A nombre de otra', 'x', 1)$$, '42501', null, 'no se publica a nombre de otra persona');
select throws_ok($$update public.posts set title = 'Otro título' where id = (select id from ids where key = 'pregunta')$$, '42501', null, 'no se edita la tabla directamente');
select throws_ok($$delete from public.posts where id = (select id from ids where key = 'pregunta')$$, '42501', null, 'no se borra de la tabla directamente');
select throws_ok($$insert into public.categories (name, position) values ('Nueva', 1)$$, '42501', null, 'un integrante no crea categorías');
select throws_ok($$select private.set_post_tags((select id from ids where key = 'pregunta'), array['x'])$$, '42501', null, 'las funciones internas no se pueden llamar');

-- Beto lee, pero no toca lo ajeno
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000022", "role": "authenticated"}';
select is((select title from public.posts where id = (select id from ids where key = 'pregunta')), 'Una pregunta de prueba', 'otra cuenta activa lee la publicación');
select throws_ok($$select public.update_post((select id from ids where key = 'pregunta'), 'Cambiada por Beto', 'x', (select id from ids where key = 'vigente'))$$, 'P0002', null, 'nadie edita la publicación de otra persona');
select throws_ok($$select public.delete_post((select id from ids where key = 'pregunta'))$$, 'P0002', null, 'nadie elimina la publicación de otra persona');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000023", "role": "authenticated"}';
select throws_ok($$select public.update_post((select id from ids where key = 'pregunta'), 'Cambiada por admin', 'x', (select id from ids where key = 'vigente'))$$, 'P0002', null, 'ni un administrador edita lo que escribió otra persona');

-- Una cuenta pendiente no ve ni publica nada
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000024", "role": "authenticated"}';
select is_empty('select id from public.posts', 'una cuenta pendiente no ve publicaciones');
select is_empty('select id from public.categories', 'una cuenta pendiente no ve categorías');
select throws_ok($$select public.create_post('question', 'Una pregunta', 'Contenido', (select id from ids where key = 'vigente'))$$, '42501', null, 'una cuenta pendiente no publica');

-- Ana edita
reset role;
update categories set is_active = false where id = (select id from ids where key = 'vigente');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000021", "role": "authenticated"}';
select lives_ok($$select public.update_post((select id from ids where key = 'pregunta'), 'Una pregunta de prueba', 'Contenido', (select id from ids where key = 'vigente'), array['c#', 'postman'])$$, 'conserva su categoría aunque se haya desactivado');
select ok((select edited_at is null from public.posts where id = (select id from ids where key = 'pregunta')), 'guardar sin cambiar el texto no la marca como editada');
select set_eq($$select t.name from public.post_tags pt join public.tags t on t.id = pt.tag_id where pt.post_id = (select id from ids where key = 'pregunta')$$, array['c#', 'postman'], 'al editar se reemplazan las etiquetas');
select throws_ok($$select public.update_post((select id from ids where key = 'pregunta'), 'Una pregunta', 'Contenido', (select id from ids where key = 'retirada'))$$, '22023', null, 'no puede pasarla a una categoría desactivada');
select lives_ok($$select public.update_post((select id from ids where key = 'pregunta'), 'Un título distinto', 'Contenido', (select id from ids where key = 'otros'))$$, 'el autor cambia el título y la categoría');
select ok((select edited_at is not null and title = 'Un título distinto' from public.posts where id = (select id from ids where key = 'pregunta')), 'el cambio se guarda y la marca como editada');

-- Borrar una cuenta no borra lo que compartió
reset role;
select throws_ok($$delete from auth.users where id = '00000000-0000-4000-8000-000000000021'$$, '23503', null, 'no se borra una cuenta que tiene publicaciones');
update profiles set status = 'inactive' where id = '00000000-0000-4000-8000-000000000021';
set local role authenticated;
select throws_ok($$select public.delete_post((select id from ids where key = 'pregunta'))$$, '42501', null, 'una cuenta desactivada no elimina publicaciones');
reset role;
update profiles set status = 'active' where id = '00000000-0000-4000-8000-000000000021';
set local role authenticated;

-- Ana elimina
select lives_ok($$select public.delete_post((select id from ids where key = 'pregunta'))$$, 'el autor elimina su publicación');
select is_empty($$select 1 from public.posts where id = (select id from ids where key = 'pregunta')$$, 'la publicación eliminada ya no existe');
reset role;

select * from finish();
rollback;

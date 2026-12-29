begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(18);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000171', 'admin@prueba.invalid', '{"full_name": "Prueba Admin"}'),
  ('00000000-0000-4000-8000-000000000172', 'ana@prueba.invalid', '{"full_name": "Prueba Ana"}');
update profiles set status = 'active', role = 'admin' where id = '00000000-0000-4000-8000-000000000171';
update profiles set status = 'active' where id = '00000000-0000-4000-8000-000000000172';

create temp table ids (key text primary key, id bigint);
grant all on ids to public;
with created as (
  insert into posts (author_id, kind, title, body, category_id)
  select '00000000-0000-4000-8000-000000000172', kind::post_kind, title, 'Contenido', (select id from categories where name = 'Otros')
  from (values ('question', 'Prueba original'), ('question', 'Prueba repetida'), ('question', 'Prueba tercera'), ('contribution', 'Prueba aporte')) as t (kind, title)
  returning id, title
)
insert into ids select split_part(title, ' ', 2), id from created;

-- Quién puede
set local role anon;
select throws_ok($$select public.set_duplicate((select id from ids where key = 'repetida'), (select id from ids where key = 'original'))$$, '42501', null, 'sin sesión no se marca');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000172", "role": "authenticated"}';
select throws_ok($$select public.set_duplicate((select id from ids where key = 'repetida'), (select id from ids where key = 'original'))$$, '42501', null, 'un integrante no marca, ni las suyas');

-- Marcar
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000171", "role": "authenticated"}';
select lives_ok($$select public.set_duplicate((select id from ids where key = 'repetida'), (select id from ids where key = 'original'))$$, 'un administrador marca una pregunta como duplicada');
select is((select duplicate_of from public.posts where id = (select id from ids where key = 'repetida')), (select id from ids where key = 'original'), 'queda enlazada con la original');
select results_eq($$select status::text, edited_at from public.posts where id = (select id from ids where key = 'repetida')$$, $$values ('pending', null::timestamptz)$$, 'no cambia su estado ni figura como editada');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000172", "role": "authenticated"}';
select isnt((select duplicate_of from public.posts where id = (select id from ids where key = 'repetida')), null, 'los demás la ven');

-- Lo que no se admite
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000171", "role": "authenticated"}';
select throws_ok($$select public.set_duplicate((select id from ids where key = 'tercera'), (select id from ids where key = 'tercera'))$$, '22023', null, 'una pregunta no es duplicada de sí misma');
select throws_ok($$select public.set_duplicate((select id from ids where key = 'tercera'), (select id from ids where key = 'repetida'))$$, '22023', null, 'ni de otra duplicada');
select throws_ok($$select public.set_duplicate((select id from ids where key = 'original'), (select id from ids where key = 'repetida'))$$, '22023', null, 'no hay ciclos');
select throws_ok($$select public.set_duplicate((select id from ids where key = 'tercera'), (select id from ids where key = 'aporte'))$$, '22023', null, 'la original es una pregunta');
select throws_ok($$select public.set_duplicate((select id from ids where key = 'tercera'), -1)$$, '22023', null, 'la original existe');
select throws_ok($$select public.set_duplicate((select id from ids where key = 'aporte'), (select id from ids where key = 'original'))$$, 'P0002', null, 'un aporte no se marca');

-- Marcar la original la reemplaza en las que apuntaban a ella
select lives_ok($$select public.set_duplicate((select id from ids where key = 'original'), (select id from ids where key = 'tercera'))$$, 'la que era original puede marcarse');
select is((select count(*) from public.posts where duplicate_of = (select id from ids where key = 'tercera')), 2::bigint, 'y sus duplicadas pasan a la nueva original');

-- Quitar la marca
select lives_ok($$select public.set_duplicate((select id from ids where key = 'repetida'))$$, 'se puede quitar la marca');
select is((select duplicate_of from public.posts where id = (select id from ids where key = 'repetida')), null, 'y deja de estar enlazada');

-- Si se elimina la original
select lives_ok($$select public.moderate_post((select id from ids where key = 'tercera'), 'Un motivo')$$, 'la original se puede retirar');
select is((select duplicate_of from public.posts where id = (select id from ids where key = 'original')), null, 'las que la tenían dejan de ser duplicadas');
reset role;

select * from finish();
rollback;

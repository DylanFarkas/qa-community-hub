begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(12);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000181', 'admin@prueba.invalid', '{"full_name": "Prueba Admin"}'),
  ('00000000-0000-4000-8000-000000000182', 'ana@prueba.invalid', '{"full_name": "Prueba Ana"}'),
  ('00000000-0000-4000-8000-000000000183', 'beto@prueba.invalid', '{"full_name": "Prueba Beto"}'),
  ('00000000-0000-4000-8000-000000000184', 'inactiva@prueba.invalid', '{"full_name": "Prueba Inactiva"}');
update profiles set status = 'active', role = 'admin' where id = '00000000-0000-4000-8000-000000000181';
update profiles set status = 'active' where id in ('00000000-0000-4000-8000-000000000182', '00000000-0000-4000-8000-000000000183');
update profiles set status = 'inactive' where id = '00000000-0000-4000-8000-000000000184';
insert into categories (name, position) values ('Prueba Mucha', 1), ('Prueba Poca', 2);

-- Quién puede
set local role anon;
select throws_ok('select * from public.activity_summary()', '42501', null, 'sin sesión no se ve el panel');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000182", "role": "authenticated"}';
select throws_ok('select * from public.activity_summary()', '42501', null, 'un integrante no ve los totales');
select throws_ok('select * from public.top_members()', '42501', null, 'ni quién participa más');
select throws_ok('select * from public.top_categories()', '42501', null, 'ni las categorías con más actividad');

-- Hay datos reales: se compara el antes y el después.
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000181", "role": "authenticated"}';
create temp table before as select * from public.activity_summary();
reset role;
grant select on before to authenticated;

-- 4 preguntas de Ana (pendiente, en conversación, solucionada y duplicada) y 1
-- aporte de la inactiva
create temp table ids as
with created as (
  insert into posts (author_id, kind, title, body, category_id, created_at)
  select author_id::uuid, kind::post_kind, title, 'x', (select id from categories where name = 'Prueba Poca'), now() - interval '10 days'
  from (values
    ('00000000-0000-4000-8000-000000000182', 'question', 'pendiente'),
    ('00000000-0000-4000-8000-000000000182', 'question', 'conversación'),
    ('00000000-0000-4000-8000-000000000182', 'question', 'solucionada'),
    ('00000000-0000-4000-8000-000000000182', 'question', 'duplicada'),
    ('00000000-0000-4000-8000-000000000184', 'contribution', 'aporte')
  ) as t (author_id, kind, title)
  returning id, title
)
select title as key, id from created;
insert into replies (post_id, author_id, body, created_at)
select id, '00000000-0000-4000-8000-000000000183', 'Respuesta', now() - interval '10 days' + case key when 'conversación' then interval '1 hour' else interval '3 hours' end
from ids where key in ('conversación', 'solucionada');
insert into replies (post_id, parent_id, author_id, body)
select r.post_id, r.id, '00000000-0000-4000-8000-000000000182', 'Comentario' from replies r join ids on ids.id = r.post_id where ids.key = 'conversación';
-- Lo eliminado no cuenta
insert into replies (post_id, author_id, body, deleted_at)
select id, '00000000-0000-4000-8000-000000000181', null, now() from ids where key = 'pendiente';
update posts set solution_id = (select r.id from replies r where r.post_id = posts.id) where id = (select id from ids where key = 'solucionada');
update posts set duplicate_of = (select id from ids where key = 'pendiente') where id = (select id from ids where key = 'duplicada');
insert into favorites (user_id, post_id) select '00000000-0000-4000-8000-000000000183', id from ids where key = 'aporte';

set local role authenticated;
select results_eq(
  $$select a.posts - b.posts, a.questions - b.questions, a.pending_questions - b.pending_questions, a.solved_questions - b.solved_questions, a.duplicate_questions - b.duplicate_questions, a.answers - b.answers, a.comments - b.comments, a.favorites - b.favorites from public.activity_summary() a, before b$$,
  $$values (5::bigint, 4::bigint, 2::bigint, 1::bigint, 1::bigint, 2::bigint, 1::bigint, 1::bigint)$$,
  'cuenta publicaciones, estados, respuestas, comentarios y favoritos');
select results_eq(
  $$select a.active_members - b.active_members, a.participating_members - b.participating_members from public.activity_summary() a, before b$$,
  $$values (0::bigint, 2::bigint)$$,
  'participan Ana y Beto, no la cuenta inactiva ni quien eliminó lo suyo');
reset role;
create temp table expected as
  select avg(d) as seconds from (
    select extract(epoch from min(r.created_at) - p.created_at) as d
    from posts p join replies r on r.post_id = p.id
    where p.kind = 'question' and r.parent_id is null and r.deleted_at is null and r.author_id <> p.author_id
    group by p.id
  ) as t;
grant select on expected to authenticated;
set local role authenticated;
select ok(abs((select first_answer_seconds from public.activity_summary()) - (select seconds from expected)) < 0.001, 'el promedio de primera respuesta coincide con el cálculo directo');

-- Primeros lugares
reset role;
insert into posts (author_id, kind, title, body, category_id)
select '00000000-0000-4000-8000-000000000183', 'contribution', 'Relleno ' || n, 'x', (select id from categories where name = 'Prueba Mucha') from generate_series(1, 100000) n where n <= 30 + (select count(*) from posts) + (select count(*) from replies);
create temp table total as select count(*) as posts from posts where author_id = '00000000-0000-4000-8000-000000000183';
grant select on total to authenticated;
set local role authenticated;
select results_eq($$select full_name, posts, messages from public.top_members() limit 1$$, $$select 'Prueba Beto', posts, 2::bigint from total$$, 'primero, quien más participa');
select ok((select count(*) from public.top_members()) between 3 and 5, 'cinco personas como máximo');
select results_eq($$select name, posts, messages from public.top_categories() limit 1$$, $$select 'Prueba Mucha', posts, 0::bigint from total$$, 'primero, la categoría con más actividad');
select ok((select count(*) from public.top_categories()) <= 5, 'cinco categorías como máximo');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000182", "role": "authenticated"}';
select is_empty('select id from public.favorites', 'los favoritos de otra persona siguen siendo privados');
reset role;

select * from finish();
rollback;

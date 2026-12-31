begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(6);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000201', 'admin@prueba.invalid', '{"full_name": "Prueba Admin"}'),
  ('00000000-0000-4000-8000-000000000202', 'ana@prueba.invalid', '{"full_name": "Prueba Ana"}');
update profiles set status = 'active', role = 'admin' where id = '00000000-0000-4000-8000-000000000201';
update profiles set status = 'active' where id = '00000000-0000-4000-8000-000000000202';

-- Quién puede
set local role anon;
select throws_ok('select * from public.questions_by_week()', '42501', null, 'sin sesión no se ve');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000202", "role": "authenticated"}';
select throws_ok('select * from public.questions_by_week()', '42501', null, 'un integrante tampoco');

-- Hay datos reales: se compara el antes y el después.
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000201", "role": "authenticated"}';
create temp table before as select * from public.questions_by_week();
reset role;
grant select on before to authenticated;

select results_eq(
  'select week from before order by week',
  $$select (date_trunc('week', now() at time zone 'America/Bogota') - n * interval '1 week')::date from generate_series(11, 0, -1) n$$,
  'son 12 semanas seguidas, desde el lunes, hasta la actual');

-- Hace 3 semanas: el primer y el último instante cuentan en esa semana. Un
-- aporte no cuenta, ni lo de hace más de 12 semanas.
create temp table monday as
  select date_trunc('week', now() at time zone 'America/Bogota') - interval '3 weeks' as at;
create temp table ids as
with created as (
  insert into posts (author_id, kind, title, body, category_id, created_at)
  select '00000000-0000-4000-8000-000000000202', kind::post_kind, title, 'x', (select id from categories where name = 'Otros'), (at + after::interval) at time zone 'America/Bogota'
  from monday, (values
    ('question', 'pendiente', '0 seconds'),
    ('question', 'conversación', '6 days 23:59:59'),
    ('question', 'solucionada', '2 days'),
    ('question', 'semana siguiente', '7 days'),
    ('question', 'antigua', '-8 weeks -1 second'),
    ('contribution', 'aporte', '1 day')
  ) as t (kind, title, after)
  returning id, title
)
select title as key, id from created;
insert into replies (post_id, author_id, body)
select id, '00000000-0000-4000-8000-000000000201', 'Respuesta' from ids where key in ('conversación', 'solucionada');
update posts set solution_id = (select r.id from replies r where r.post_id = posts.id) where id = (select id from ids where key = 'solucionada');
grant select on monday to authenticated;

set local role authenticated;
create temp table added as
  select a.week, a.solved - b.solved as solved, a.in_conversation - b.in_conversation as in_conversation, a.pending - b.pending as pending
  from public.questions_by_week() a join before b using (week);
select results_eq(
  $$select solved, in_conversation, pending from added join monday on week = at::date$$,
  $$values (1::bigint, 1::bigint, 1::bigint)$$,
  'cada pregunta cuenta en su semana, según en qué va');
select results_eq(
  $$select solved, in_conversation, pending from added join monday on week = at::date + 7$$,
  $$values (0::bigint, 0::bigint, 1::bigint)$$,
  'el lunes a las 0:00 empieza la siguiente');
select results_eq(
  $$select sum(solved + in_conversation + pending) from added$$,
  $$values (4::numeric)$$,
  'no cuentan los aportes ni lo anterior a las 12 semanas');
reset role;

select * from finish();
rollback;

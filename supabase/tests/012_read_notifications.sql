begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(18);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000c1', 'ana@prueba.invalid', '{"full_name": "Prueba Ana"}'),
  ('00000000-0000-4000-8000-0000000000c2', 'beto@prueba.invalid', '{"full_name": "Prueba Beto"}');
update profiles set status = 'active' where id in ('00000000-0000-4000-8000-0000000000c1', '00000000-0000-4000-8000-0000000000c2');

create temp table ids (key text primary key, id bigint);
grant all on ids to public;
with p as (
  insert into posts (author_id, kind, title, body, category_id)
  values ('00000000-0000-4000-8000-0000000000c1', 'question', 'Prueba pregunta', 'Contenido', (select id from categories where name = 'Otros'))
  returning id
)
insert into ids select 'pregunta', id from p;
-- Cuatro avisos para Ana y uno para Beto.
with r as (
  insert into replies (post_id, author_id, body)
  select (select id from ids where key = 'pregunta'), '00000000-0000-4000-8000-0000000000c2', body
  from unnest(array['uno', 'dos', 'tres', 'cuatro']) with ordinality as t (body, position) order by position
  returning id, body
)
insert into ids select 'r-' || body, id from r;
insert into replies (post_id, parent_id, author_id, body)
values ((select id from ids where key = 'pregunta'), (select id from ids where key = 'r-uno'), '00000000-0000-4000-8000-0000000000c1', 'Gracias');
insert into ids select 'aviso-' || i.key, n.id from notifications n join ids i on i.id = n.reply_id where i.key like 'r-%';
insert into ids select 'aviso-beto', id from notifications where user_id = '00000000-0000-4000-8000-0000000000c2';

-- Sin sesión
set local role anon;
select throws_ok($$select public.mark_notification_read(1)$$, '42501', null, 'sin sesión no se marca un aviso');
select throws_ok($$select public.mark_all_notifications_read(1)$$, '42501', null, 'ni todos');

-- Uno
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000c1", "role": "authenticated"}';
select is((select count(*) from public.notifications where read_at is null), 4::bigint, 'los avisos empiezan sin leer');
select lives_ok($$select public.mark_notification_read((select id from ids where key = 'aviso-r-dos'))$$, 'marca uno como leído');
select results_eq($$select id from public.notifications where read_at is not null$$, $$select id from ids where key = 'aviso-r-dos'$$, 'y solo ese');
reset role;
update notifications set read_at = '2020-01-01' where id = (select id from ids where key = 'aviso-r-dos');
set local role authenticated;
select lives_ok($$select public.mark_notification_read((select id from ids where key = 'aviso-r-dos'))$$, 'marcarlo otra vez no falla');
select is((select read_at from public.notifications where id = (select id from ids where key = 'aviso-r-dos')), '2020-01-01'::timestamptz, 'y conserva cuándo se leyó');
select lives_ok($$select public.mark_notification_read(-1)$$, 'uno que ya no existe no falla');

-- Ajenos
select lives_ok($$select public.mark_notification_read((select id from ids where key = 'aviso-beto'))$$, 'intentar marcar uno ajeno no revela si existe');
reset role;
select ok((select read_at is null from notifications where id = (select id from ids where key = 'aviso-beto')), 'y no lo cambia');
set local role authenticated;

-- Todos los que se vieron
select lives_ok($$select public.mark_all_notifications_read((select id from ids where key = 'aviso-r-tres'))$$, 'marca todos hasta el último que vio');
select results_eq($$select id from public.notifications where read_at is null$$, $$select id from ids where key = 'aviso-r-cuatro'$$, 'el que llegó después sigue sin leer');
select public.mark_all_notifications_read(9007199254740991);
select is((select count(*) from public.notifications where read_at is null), 0::bigint, 'puede marcarlos todos');
reset role;
select ok((select read_at is null from notifications where id = (select id from ids where key = 'aviso-beto')), 'los de otra persona no cambian');

-- Cuentas sin acceso
update profiles set status = 'inactive' where id = '00000000-0000-4000-8000-0000000000c2';
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000c2", "role": "authenticated"}';
select throws_ok($$select public.mark_notification_read((select id from ids where key = 'aviso-beto'))$$, '42501', null, 'una cuenta desactivada no marca avisos');
select throws_ok($$select public.mark_all_notifications_read(9007199254740991)$$, '42501', null, 'ni todos a la vez');
reset role;

-- Los índices sirven para el contador y la lista
select has_index('public', 'notifications', 'notifications_unread_idx', array['user_id'], 'índice para contar los no leídos');
select has_index('public', 'notifications', 'notifications_user_idx', 'índice para listar los más recientes');

select * from finish();
rollback;

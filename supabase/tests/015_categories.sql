begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(26);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000151', 'admin@prueba.invalid', '{"full_name": "Prueba Admin"}'),
  ('00000000-0000-4000-8000-000000000152', 'activa@prueba.invalid', '{"full_name": "Prueba Activa"}');
update profiles set status = 'active', role = 'admin' where id = '00000000-0000-4000-8000-000000000151';
update profiles set status = 'active' where id = '00000000-0000-4000-8000-000000000152';

create temp table ids (key text primary key, id bigint);
grant all on ids to authenticated;

-- Sin sesión
set local role anon;
select throws_ok($$select public.create_category('Zeta nueva')$$, '42501', null, 'sin sesión no se crean categorías');

select throws_ok('select * from public.category_usage()', '42501', null, 'sin sesión no se consulta su uso');

-- Integrante
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000152", "role": "authenticated"}';
select throws_ok($$select public.create_category('Zeta nueva')$$, '42501', null, 'un integrante no crea categorías');
select throws_ok($$select public.rename_category((select id from public.categories where name = 'Otros'), 'Zeta')$$, '42501', null, 'un integrante no las renombra');
select throws_ok($$select public.set_category_active((select id from public.categories where name = 'Otros'), false)$$, '42501', null, 'un integrante no las desactiva');
select throws_ok($$update public.categories set name = 'Zeta' where name = 'Otros'$$, '42501', null, 'nadie las cambia por fuera de las funciones');
select throws_ok('select private.assert_admin()', '42501', null, 'la comprobación interna no se puede llamar');

-- Administrador
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000151", "role": "authenticated"}';
select lives_ok($$insert into ids select 'zeta', public.create_category(' Zeta nueva ')$$, 'un administrador crea una categoría');
select results_eq($$select name, is_active from public.categories where id = (select id from ids where key = 'zeta')$$, $$values ('Zeta nueva', true)$$, 'nace activa y sin espacios de más');
select is((select name from public.categories where position < 1000 order by position desc, id desc limit 1), 'Zeta nueva', 'queda después de las demás');
select ok((select position from public.categories where id = (select id from ids where key = 'zeta')) < 1000, 'y antes de Otros');
select throws_ok($$select public.create_category('ZETA NUEVA')$$, '23505', null, 'no hay dos con el mismo nombre');
select throws_ok($$select public.create_category(' a ')$$, '23514', null, 'el nombre no puede ser tan corto');
select throws_ok($$select public.create_category(E'Zeta\u200B oculta')$$, '23514', null, 'el nombre no admite caracteres invisibles');
select throws_ok($$select public.create_category(null)$$, '23502', null, 'el nombre es obligatorio');
select throws_ok($$select public.rename_category((select id from ids where key = 'zeta'), 'otros')$$, '23505', null, 'no se renombra como otra que ya existe');
select throws_ok($$select public.rename_category(-1, 'Zeta')$$, 'P0002', null, 'renombrar una que no existe da error');
select throws_ok($$select public.set_category_active(-1, true)$$, 'P0002', null, 'activar una que no existe da error');

-- Lo ya publicado
insert into ids select 'pregunta', public.create_post('question', 'Prueba con categoría', 'Contenido', (select id from ids where key = 'zeta'));
select is((select posts from public.category_usage() where category_id = (select id from ids where key = 'zeta')), 1::bigint, 'se cuentan sus publicaciones');
select public.rename_category((select id from ids where key = 'zeta'), 'Zeta renombrada');
select public.set_category_active((select id from ids where key = 'zeta'), false);
select results_eq($$select c.name, c.is_active from public.posts p join public.categories c on c.id = p.category_id where p.id = (select id from ids where key = 'pregunta')$$, $$values ('Zeta renombrada', false)$$, 'la publicación conserva su categoría, con el nombre nuevo');
select lives_ok($$select public.update_post((select id from ids where key = 'pregunta'), 'Prueba con otro título', 'Contenido', (select id from ids where key = 'zeta'))$$, 'y se puede seguir editando');
select throws_ok($$select public.create_post('question', 'Otra pregunta', 'Contenido', (select id from ids where key = 'zeta'))$$, '22023', null, 'pero no se publica en una desactivada');
select lives_ok($$select public.set_category_active((select id from ids where key = 'zeta'), true)$$, 'se puede volver a activar');
select lives_ok($$select public.create_post('question', 'Otra pregunta', 'Contenido', (select id from ids where key = 'zeta'))$$, 'y volver a usar');

-- Siempre queda una
reset role;
update categories set is_active = (id = (select id from ids where key = 'zeta'));
set local role authenticated;
select throws_ok($$select public.set_category_active((select id from ids where key = 'zeta'), false)$$, 'P0001', null, 'no se desactiva la última');
select is((select count(*) from public.categories where is_active), 1::bigint, 'y esa sigue activa');
reset role;

select * from finish();
rollback;

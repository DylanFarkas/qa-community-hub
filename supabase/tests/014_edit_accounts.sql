begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(18);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000141', 'admin@prueba.invalid', '{"full_name": "Zoraida Admin"}'),
  ('00000000-0000-4000-8000-000000000142', 'admin2@prueba.invalid', '{"full_name": "Zoraida Dos"}'),
  ('00000000-0000-4000-8000-000000000143', 'activa@prueba.invalid', '{"full_name": "Zoraida Activa"}');

update profiles set status = 'active', role = 'admin'
where id in ('00000000-0000-4000-8000-000000000141', '00000000-0000-4000-8000-000000000142');
update profiles set status = 'active' where id = '00000000-0000-4000-8000-000000000143';

-- Sin sesión
set local role anon;
select throws_ok($$select public.update_account('00000000-0000-4000-8000-000000000143', 'Otra Persona', null, 'admin')$$, '42501', null, 'sin sesión no se editan cuentas');

-- Integrante
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000143", "role": "authenticated"}';
select throws_ok($$select public.update_account('00000000-0000-4000-8000-000000000143', 'Zoraida Activa', null, 'admin')$$, '42501', null, 'un integrante no se vuelve administrador');
select throws_ok($$select public.update_account('00000000-0000-4000-8000-000000000141', 'Otra Persona', null, 'member')$$, '42501', null, 'un integrante no edita a otra persona');

-- Administrador
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000141", "role": "authenticated"}';
select lives_ok($$select public.update_account('00000000-0000-4000-8000-000000000143', ' Zoraida Núñez ', ' Analista QA ', 'member')$$, 'un administrador corrige el nombre y el cargo');
select results_eq($$select full_name, job_title, role::text from public.list_accounts() where id = '00000000-0000-4000-8000-000000000143'$$, $$values ('Zoraida Núñez', 'Analista QA', 'member')$$, 'el cambio se guarda sin espacios de más y sale en la lista');
select is((select username from public.profiles where id = '00000000-0000-4000-8000-000000000143'), 'zoraida.activa', 'el nombre de usuario no cambia');
select lives_ok($$select public.update_account('00000000-0000-4000-8000-000000000143', 'Zoraida Núñez', '', 'member')$$, 'el cargo se puede quitar');
select is((select job_title from public.profiles where id = '00000000-0000-4000-8000-000000000143'), null, 'un cargo vacío queda sin valor');
select throws_ok($$select public.update_account('00000000-0000-4000-8000-000000000143', ' a ', null, 'member')$$, '23514', null, 'el nombre no puede ser tan corto');
select throws_ok($$select public.update_account('00000000-0000-4000-8000-000000000143', E'Zoraida\u202E Admin', null, 'member')$$, '23514', null, 'el nombre no admite caracteres invisibles');
select throws_ok($$select public.update_account('00000000-0000-4000-8000-000000000143', null, null, 'member')$$, '23502', null, 'el nombre es obligatorio');
select throws_ok($$select public.update_account('00000000-0000-4000-8000-000000000141', 'Zoraida Admin', null, 'member')$$, 'P0001', null, 'nadie edita su propia cuenta: siempre queda un administrador');
select throws_ok($$select public.update_account('00000000-0000-4000-8000-0000000000ff', 'Otra Persona', null, 'member')$$, 'P0002', null, 'editar una cuenta que no existe da error');

-- Dar y quitar el rol tiene efecto de inmediato
select lives_ok($$select public.update_account('00000000-0000-4000-8000-000000000143', 'Zoraida Núñez', null, 'admin')$$, 'un administrador nombra a otro');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000143", "role": "authenticated"}';
select isnt_empty('select id from public.list_accounts()', 'quien recibe el rol ya administra');
select lives_ok($$select public.update_account('00000000-0000-4000-8000-000000000142', 'Zoraida Dos', null, 'member')$$, 'un administrador le quita el rol a otro');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000142", "role": "authenticated"}';
select throws_ok('select * from public.list_accounts()', '42501', null, 'quien pierde el rol ya no ve los correos');
select throws_ok($$select public.update_account('00000000-0000-4000-8000-000000000143', 'Zoraida Núñez', null, 'member')$$, '42501', null, 'quien pierde el rol ya no edita cuentas');
reset role;

select * from finish();
rollback;

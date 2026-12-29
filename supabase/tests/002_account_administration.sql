begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(30);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000011', 'admin@prueba.invalid', '{"full_name": "Prueba Admin"}'),
  ('00000000-0000-4000-8000-000000000012', 'admin2@prueba.invalid', '{"full_name": "Prueba Admin Dos"}'),
  ('00000000-0000-4000-8000-000000000013', 'activa@prueba.invalid', '{"full_name": "Prueba Activa"}'),
  ('00000000-0000-4000-8000-000000000014', 'pendiente@prueba.invalid', '{"full_name": "Prueba Pendiente"}');

update profiles set status = 'active', role = 'admin'
where id in ('00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000012');
update profiles set status = 'active' where id = '00000000-0000-4000-8000-000000000013';

-- Sin sesión
set local role anon;
select throws_ok('select * from public.my_account()', '42501', null, 'sin sesión no se consulta ninguna cuenta');
select throws_ok('select * from public.list_accounts()', '42501', null, 'sin sesión no se listan cuentas');
select throws_ok($$select public.set_account_status('00000000-0000-4000-8000-000000000014', 'active')$$, '42501', null, 'sin sesión no se activan cuentas');

-- Cuenta pendiente
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000014", "role": "authenticated"}';
select results_eq('select id::text, status::text, must_change_password from public.my_account()', $$values ('00000000-0000-4000-8000-000000000014', 'pending', false)$$, 'cada quien consulta solo su cuenta');
select throws_ok($$select public.set_account_status('00000000-0000-4000-8000-000000000014', 'active')$$, '42501', null, 'una cuenta pendiente no puede activarse');

-- Integrante
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000013", "role": "authenticated"}';
select throws_ok('select * from public.list_accounts()', '42501', null, 'un integrante no ve los correos');
select throws_ok($$select public.set_account_status('00000000-0000-4000-8000-000000000014', 'active')$$, '42501', null, 'un integrante no activa cuentas');
select throws_ok($$select public.require_password_change('00000000-0000-4000-8000-000000000014')$$, '42501', null, 'un integrante no genera contraseñas temporales');
select throws_ok($$select private.assert_can_manage('00000000-0000-4000-8000-000000000014')$$, '42501', null, 'la comprobación interna no se puede llamar');
select throws_ok('select must_change_password from public.profiles', '42501', null, 'nadie ve qué cuentas tienen una contraseña temporal');
select throws_ok($$update public.profiles set must_change_password = false where id = '00000000-0000-4000-8000-000000000013'$$, '42501', null, 'nadie se quita la obligación de cambiar la contraseña');

-- Administrador
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000011", "role": "authenticated"}';
select is((select email from public.list_accounts() where id = '00000000-0000-4000-8000-000000000014'), 'pendiente@prueba.invalid', 'un administrador ve los correos');
select lives_ok($$select public.set_account_status('00000000-0000-4000-8000-000000000014', 'active')$$, 'un administrador activa una cuenta');
select is((select status::text from public.profiles where id = '00000000-0000-4000-8000-000000000014'), 'active', 'la activación se guarda');
select lives_ok($$select public.set_account_status('00000000-0000-4000-8000-000000000014', 'inactive')$$, 'un administrador desactiva una cuenta');
select throws_ok($$select public.set_account_status('00000000-0000-4000-8000-000000000014', 'pending')$$, 'P0001', null, 'una cuenta revisada no vuelve a pendiente');
select throws_ok($$select public.set_account_status('00000000-0000-4000-8000-000000000011', 'inactive')$$, 'P0001', null, 'un administrador no se desactiva a sí mismo');
select throws_ok($$select public.require_password_change('00000000-0000-4000-8000-000000000011')$$, 'P0001', null, 'un administrador no se genera una contraseña temporal');
select throws_ok($$select public.set_account_status('00000000-0000-4000-8000-0000000000ff', 'active')$$, 'P0002', null, 'activar una cuenta que no existe da error');
select throws_ok($$select public.require_password_change('00000000-0000-4000-8000-000000000014')$$, 'P0002', null, 'no hay contraseña temporal para una cuenta inactiva');
select lives_ok($$select public.require_password_change('00000000-0000-4000-8000-000000000013')$$, 'un administrador exige cambiar la contraseña');
select throws_ok($$update public.profiles set status = 'active' where id = '00000000-0000-4000-8000-000000000014'$$, '42501', null, 'ni un administrador cambia el estado por fuera de la función');

-- Con contraseña temporal
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000013", "role": "authenticated"}';
select is((select must_change_password from public.my_account()), true, 'la persona sabe que debe cambiar su contraseña');
select results_eq('select id::text from public.profiles', array['00000000-0000-4000-8000-000000000013'], 'con contraseña temporal no se ve a nadie más');
select is_empty($$update public.profiles set full_name = 'Otro Nombre' where id = '00000000-0000-4000-8000-000000000013' returning id$$, 'con contraseña temporal no se edita el perfil');

-- Un administrador con contraseña temporal tampoco administra
reset role;
set local role service_role;
select lives_ok($$update public.profiles set must_change_password = false where id = '00000000-0000-4000-8000-000000000013'$$, 'el servidor quita la obligación tras el cambio');
reset role;
update profiles set must_change_password = true where id = '00000000-0000-4000-8000-000000000012';
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000012", "role": "authenticated"}';
select throws_ok($$select public.set_account_status('00000000-0000-4000-8000-000000000013', 'inactive')$$, '42501', null, 'un administrador con contraseña temporal no administra');

-- Entre administradores
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000011", "role": "authenticated"}';
select lives_ok($$select public.set_account_status('00000000-0000-4000-8000-000000000012', 'inactive')$$, 'un administrador desactiva a otro');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000012", "role": "authenticated"}';
select throws_ok($$select public.set_account_status('00000000-0000-4000-8000-000000000011', 'inactive')$$, '42501', null, 'el desactivado ya no puede desactivar a nadie');
select throws_ok('select * from public.list_accounts()', '42501', null, 'el desactivado ya no ve los correos');
reset role;

select * from finish();
rollback;

begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(32);

-- Datos: cada cuenta se crea como lo hace Supabase Auth.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000001', 'pendiente@prueba.invalid', '{"full_name": "Pía Ñáñez Prueba", "role": "admin", "status": "active"}'),
  ('00000000-0000-4000-8000-000000000002', 'activa@prueba.invalid', '{"full_name": "  Prueba   Activa "}'),
  ('00000000-0000-4000-8000-000000000003', 'admin@prueba.invalid', '{"full_name": "Prueba Admin"}'),
  ('00000000-0000-4000-8000-000000000004', 'inactiva@prueba.invalid', '{"full_name": "Prueba Inactiva"}'),
  ('00000000-0000-4000-8000-000000000005', 'repetida@prueba.invalid', '{"full_name": "Prueba Activa"}'),
  ('00000000-0000-4000-8000-000000000006', 'sin-nombre@prueba.invalid', null),
  ('00000000-0000-4000-8000-000000000007', 'larga@prueba.invalid', jsonb_build_object('full_name', repeat('Nombre Largo ', 20))),
  ('00000000-0000-4000-8000-000000000008', 'invisible@prueba.invalid', jsonb_build_object('full_name', E'Prueba\u202E Invisible\u200B'));

-- Alta de la cuenta
select is((select status::text from profiles where id = '00000000-0000-4000-8000-000000000001'), 'pending', 'una cuenta nueva queda pendiente, aunque el registro pida otro estado');
select is((select role::text from profiles where id = '00000000-0000-4000-8000-000000000001'), 'member', 'una cuenta nueva es de integrante, aunque el registro pida ser admin');
select is((select username from profiles where id = '00000000-0000-4000-8000-000000000001'), 'pia.nanez.prueba', 'el usuario se genera sin tildes ni eñes');
select is((select full_name from profiles where id = '00000000-0000-4000-8000-000000000002'), 'Prueba Activa', 'se limpian los espacios sobrantes del nombre');
select isnt((select username from profiles where id = '00000000-0000-4000-8000-000000000005'), (select username from profiles where id = '00000000-0000-4000-8000-000000000002'), 'dos personas con el mismo nombre tienen usuarios distintos');
select is((select full_name from profiles where id = '00000000-0000-4000-8000-000000000006'), 'Integrante', 'un registro sin nombre no falla');
select ok((select char_length(full_name) <= 80 and char_length(username) <= 30 from profiles where id = '00000000-0000-4000-8000-000000000007'), 'un nombre muy largo se recorta');
select is((select full_name from profiles where id = '00000000-0000-4000-8000-000000000008'), 'Prueba Invisible', 'se quitan los caracteres invisibles del nombre');

update profiles set status = 'active' where id in ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000003');
update profiles set role = 'admin' where id = '00000000-0000-4000-8000-000000000003';
update profiles set status = 'inactive' where id = '00000000-0000-4000-8000-000000000004';

-- Sin sesión
set local role anon;
select throws_ok('select id from public.profiles', '42501', null, 'sin sesión no se puede leer');
reset role;

-- Cuenta pendiente
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000001", "role": "authenticated"}';
select results_eq('select id::text from public.profiles', array['00000000-0000-4000-8000-000000000001'], 'una cuenta pendiente solo ve su propio perfil');
update public.profiles set job_title = 'Cambio Pendiente' where id = '00000000-0000-4000-8000-000000000001';
select ok((select job_title is null from public.profiles where id = '00000000-0000-4000-8000-000000000001'), 'una cuenta pendiente no puede editar su perfil');
select throws_ok($$update public.profiles set status = 'active' where id = '00000000-0000-4000-8000-000000000001'$$, '42501', null, 'una cuenta pendiente no puede activarse');
select throws_ok($$update public.profiles set role = 'admin' where id = '00000000-0000-4000-8000-000000000001'$$, '42501', null, 'una cuenta pendiente no puede hacerse admin');

-- Cuenta inactiva
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000004", "role": "authenticated"}';
select results_eq('select id::text from public.profiles', array['00000000-0000-4000-8000-000000000004'], 'una cuenta inactiva solo ve su propio perfil');

-- Cuenta activa
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000002", "role": "authenticated"}';
select ok(exists(select 1 from public.profiles where id = '00000000-0000-4000-8000-000000000003'), 'una cuenta activa ve otros perfiles activos');
select ok(exists(select 1 from public.profiles where id = '00000000-0000-4000-8000-000000000004'), 'una cuenta activa ve perfiles inactivos, porque sus aportes se conservan');
select is_empty($$select id from public.profiles where status = 'pending'$$, 'una cuenta activa no ve cuentas pendientes');
select lives_ok($$update public.profiles set job_title = 'Analista QA' where id = '00000000-0000-4000-8000-000000000002'$$, 'una cuenta activa edita su cargo');
select is((select full_name || ', ' || job_title from public.profiles where id = '00000000-0000-4000-8000-000000000002'), 'Prueba Activa, Analista QA', 'la edición del perfil se guarda');
update public.profiles set job_title = 'Perfil Ajeno' where id = '00000000-0000-4000-8000-000000000003';
select ok((select job_title is null from public.profiles where id = '00000000-0000-4000-8000-000000000003'), 'nadie edita el perfil de otra persona');
select throws_ok($$update public.profiles set role = 'admin' where id = '00000000-0000-4000-8000-000000000002'$$, '42501', null, 'una cuenta activa no puede hacerse admin');
select throws_ok($$update public.profiles set username = 'otro' where id = '00000000-0000-4000-8000-000000000002'$$, '42501', null, 'el nombre de usuario no se cambia desde la API');
select throws_ok($$update public.profiles set job_title = E'Prueba\u202E' where id = '00000000-0000-4000-8000-000000000002'$$, '23514', null, 'no se aceptan caracteres invisibles al editar');
select throws_ok($$delete from public.profiles where id = '00000000-0000-4000-8000-000000000002'$$, '42501', null, 'los perfiles no se borran desde la API');
select throws_ok($$update public.profiles set full_name = 'Prueba Admin' where id = '00000000-0000-4000-8000-000000000002'$$, '42501', null, 'nadie cambia su nombre desde la API');
select throws_ok($$insert into public.profiles (id, full_name, username) values (gen_random_uuid(), 'Falso', 'falso')$$, '42501', null, 'los perfiles no se crean desde la API');
select throws_ok($$select private.username_from_name('Prueba')$$, '42501', null, 'las funciones internas no se pueden llamar');

-- Administración
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000003", "role": "authenticated"}';
select ok(exists(select 1 from public.profiles where id = '00000000-0000-4000-8000-000000000001'), 'un administrador ve las cuentas pendientes');

-- Desactivar corta el acceso sin esperar a que venza el token
reset role;
update profiles set status = 'inactive' where id = '00000000-0000-4000-8000-000000000003';
set local role authenticated;
select results_eq('select id::text from public.profiles', array['00000000-0000-4000-8000-000000000003'], 'un administrador desactivado pierde el acceso de inmediato');
reset role;

-- Servidor, con la clave secreta
set local role service_role;
select lives_ok($$update public.profiles set status = 'active', role = 'member' where id = '00000000-0000-4000-8000-000000000001'$$, 'el servidor cambia el estado y el rol de una cuenta');
select throws_ok($$update public.profiles set full_name = 'Otro Nombre' where id = '00000000-0000-4000-8000-000000000001'$$, '42501', null, 'el servidor no cambia otros datos del perfil');
reset role;

delete from auth.users where id = '00000000-0000-4000-8000-000000000005';
select is_empty($$select id from public.profiles where id = '00000000-0000-4000-8000-000000000005'$$, 'al borrar la cuenta se borra su perfil');

select * from finish();
rollback;

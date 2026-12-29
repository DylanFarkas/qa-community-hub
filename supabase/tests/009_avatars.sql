begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(20);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000081', 'ana@prueba.invalid', '{"full_name": "Prueba Ana"}'),
  ('00000000-0000-4000-8000-000000000082', 'beto@prueba.invalid', '{"full_name": "Prueba Beto"}'),
  ('00000000-0000-4000-8000-000000000083', 'pendiente@prueba.invalid', '{"full_name": "Prueba Pendiente"}');
update profiles set status = 'active'
where id in ('00000000-0000-4000-8000-000000000081', '00000000-0000-4000-8000-000000000082');

-- Archivos ya subidos, con un nombre corto para cada caso.
create temp table files (key text primary key, path text);
insert into files
select key, '00000000-0000-4000-8000-00000000008' || owner || '/00000000-0000-4000-9000-00000000000' || n
from (values
  ('primera', 1, 1), ('segunda', 1, 2), ('pdf', 1, 3), ('pesada', 1, 4),
  ('animada', 1, 5), ('inexistente', 1, 9), ('ajena', 2, 1), ('pendiente', 3, 1)
) as t (key, owner, n);
grant select on files to public;

create function pg_temp.file(k text) returns text language sql stable
as $$ select path from pg_temp.files where key = k $$;
grant execute on function pg_temp.file(text) to public;

insert into storage.objects (bucket_id, name, owner_id, metadata)
select 'attachments', path, split_part(path, '/', 1),
  jsonb_build_object(
    'size', case key when 'pesada' then 2 * 1024 * 1024 else 1000 end,
    'mimetype', case key
      when 'pdf' then 'application/pdf'
      when 'animada' then 'image/gif'
      when 'segunda' then 'image/png'
      else 'image/webp'
    end)
from files where key <> 'inexistente';

set local role anon;
select throws_ok('select public.set_avatar()', '42501', null, 'sin sesión no se cambia ninguna fotografía');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000083", "role": "authenticated"}';
select throws_ok($$select public.set_avatar(pg_temp.file('pendiente'))$$, '42501', null, 'una cuenta pendiente no pone fotografía');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000081", "role": "authenticated"}';
select lives_ok($$select public.set_avatar(pg_temp.file('primera'))$$, 'cada quien pone la suya');
select is((select avatar_path from public.profiles where id = '00000000-0000-4000-8000-000000000081'), pg_temp.file('primera'), 'y queda en su perfil');
select lives_ok($$select public.set_avatar(pg_temp.file('primera'))$$, 'repetirla no falla');
select throws_ok($$select public.set_avatar(pg_temp.file('ajena'))$$, '22023', null, 'no se usa un archivo ajeno');
select throws_ok($$select public.set_avatar(pg_temp.file('inexistente'))$$, '22023', null, 'ni uno que no existe');
select throws_ok($$select public.set_avatar(pg_temp.file('pdf'))$$, '22023', null, 'ni uno que no es una imagen');
select throws_ok($$select public.set_avatar(pg_temp.file('pesada'))$$, '22023', null, 'ni una imagen de más de 1 MB');
select throws_ok($$select public.set_avatar(pg_temp.file('animada'))$$, '22023', null, 'ni una animada');
select throws_ok($$update public.profiles set avatar_path = 'x' where id = '00000000-0000-4000-8000-000000000081'$$, '42501', null, 'la ruta no se escribe directamente');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000082", "role": "authenticated"}';
select results_eq('select name from storage.objects', $$select pg_temp.file('primera')$$, 'el equipo ve la fotografía, y nada que no esté en uso');
select ok((select avatar_path is null from public.profiles where id = '00000000-0000-4000-8000-000000000082'), 'no cambia la de otra persona');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000083", "role": "authenticated"}';
select is_empty('select name from storage.objects', 'una cuenta pendiente no ve fotografías');

set local role service_role;
select is_empty('select public.list_unused_files()', 'la fotografía en uso no se borra');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000081", "role": "authenticated"}';
select lives_ok($$select public.set_avatar(pg_temp.file('segunda'))$$, 'se cambia por otra');

set local role service_role;
select results_eq('select public.list_unused_files()', $$select pg_temp.file('primera')$$, 'y la anterior queda para borrar');

set local role authenticated;
select lives_ok('select public.set_avatar()', 'se quita');
select ok((select avatar_path is null from public.profiles where id = '00000000-0000-4000-8000-000000000081'), 'y el perfil queda sin fotografía');

set local role service_role;
select is((select count(*) from public.list_unused_files()), 2::bigint, 'las dos quedan para borrar');
reset role;

select * from finish();
rollback;

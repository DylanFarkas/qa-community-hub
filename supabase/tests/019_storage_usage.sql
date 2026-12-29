begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(6);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000191', 'admin@prueba.invalid', '{"full_name": "Prueba Admin"}'),
  ('00000000-0000-4000-8000-000000000192', 'ana@prueba.invalid', '{"full_name": "Prueba Ana"}');
update profiles set status = 'active', role = 'admin' where id = '00000000-0000-4000-8000-000000000191';
update profiles set status = 'active' where id = '00000000-0000-4000-8000-000000000192';
create temp table before as
  select count(*) as files, coalesce(sum((metadata ->> 'size')::bigint), 0)::bigint as bytes from storage.objects;
grant select on before to authenticated;

set local role anon;
select throws_ok('select * from public.storage_usage()', '42501', null, 'sin sesión no se ve el uso');
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000192", "role": "authenticated"}';
select throws_ok('select * from public.storage_usage()', '42501', null, 'un integrante no ve el uso');
select throws_ok('select private.storage_used()', '42501', null, 'ni llama a la función interna');

set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000191", "role": "authenticated"}';
select results_eq('select * from public.storage_usage()', $$select files, bytes, 838860800::bigint from before$$, 'coincide con los archivos guardados');

reset role;
insert into storage.objects (bucket_id, name, owner_id, metadata) values
  ('attachments', '00000000-0000-4000-8000-000000000192/a', '00000000-0000-4000-8000-000000000192', '{"size": 1000, "mimetype": "text/plain"}'),
  ('attachments', '00000000-0000-4000-8000-000000000192/b', '00000000-0000-4000-8000-000000000192', '{"size": 838860800, "mimetype": "text/plain"}');
set local role authenticated;
select results_eq('select files, used_bytes from public.storage_usage()', $$select files + 2, bytes + 838861800 from before$$, 'suma los archivos nuevos');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-000000000192", "role": "authenticated"}';
select is((select private.can_upload()), false, 'al llegar al tope ya no se sube');
reset role;

select * from finish();
rollback;

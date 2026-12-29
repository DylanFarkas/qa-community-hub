begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(46);

-- Qué se reconoce. Los mismos casos están en src/lib/markdown-mentions.test.tsx.
create function pg_temp.mentions(body text) returns text language sql as $$
  select coalesce(string_agg(username, ' '), '') from private.mentioned_usernames(body) as username;
$$;
select is(pg_temp.mentions('Hola @ana.perez'), 'ana.perez', 'una mención');
select is(pg_temp.mentions('@ana.perez, ¿lo viste?'), 'ana.perez', 'al principio y seguida de coma');
select is(pg_temp.mentions('Gracias, @ana.perez.'), 'ana.perez', 'el punto final no es parte del usuario');
select is(pg_temp.mentions('Espera, @ana.perez...'), 'ana.perez', 'ni los puntos suspensivos');
select is(pg_temp.mentions('(@ana.perez) y ¿@beto?'), 'ana.perez beto', 'entre signos');
select is(pg_temp.mentions('**@ana.perez** y _@beto_'), 'ana.perez beto', 'con negrita y cursiva');
select is(pg_temp.mentions('@Ana.Perez'), 'ana.perez', 'con mayúsculas');
select is(pg_temp.mentions(E'uno @ana.perez\ndos @beto'), 'ana.perez beto', 'en varias líneas');
select is(pg_temp.mentions('@ana.perez/@beto'), 'ana.perez', 'separadas por una barra, solo la primera');
select is(pg_temp.mentions('@beto2 y @beto'), 'beto2 beto', 'distingue los números');
select is(pg_temp.mentions('ana.perez@banco.example'), '', 'un correo no es una mención');
select is(pg_temp.mentions('ana@beto.example y x+@beto'), '', 'ni parte de un correo');
select is(pg_temp.mentions('@ana.pérez'), '', 'un nombre con tildes no se corta a la mitad');
select is(pg_temp.mentions('@ana_perez @ana-perez @@ana'), '', 'ni con otros signos');
select is(pg_temp.mentions('npm i @playwright/test'), '', 'un paquete de npm no es una mención');
select is(pg_temp.mentions('https://medium.example/@beto y https://x.example/?u=@beto'), '', 'ni una dirección web');
select is(pg_temp.mentions('Usa `@beto` y ``@ana.perez``'), '', 'ni el código en línea');
select is(pg_temp.mentions(E'```java\n@beto\n```\n@ana.perez'), 'ana.perez', 'ni un bloque de código');
select is(pg_temp.mentions(E'~~~\n@beto\n```\n@beto\n~~~\n@ana.perez'), 'ana.perez', 'un bloque solo se cierra con su marca');
select is(pg_temp.mentions(E'````\n```\n@beto\n````\n@ana.perez'), 'ana.perez', 'y con la misma longitud');
select is(pg_temp.mentions(E'- ```\n  @beto\n  ```\n- @ana.perez'), 'ana.perez', 'dentro de una lista');
select is(pg_temp.mentions(E'> ```\n> @beto\n> ```\n> @ana.perez'), 'ana.perez', 'dentro de una cita');
select is(pg_temp.mentions(E'```\n@beto'), '', 'un bloque sin cerrar llega hasta el final');
select is(pg_temp.mentions('```@beto``` y @ana.perez'), 'ana.perez', 'tres comillas en una línea no abren un bloque');
select is(pg_temp.mentions(null), '', 'sin texto no hay menciones');

-- Un texto hostil no demora la base de datos
set local statement_timeout = '3s';
select lives_ok($$select count(*) from private.mentioned_usernames(repeat('@a.', 6600))$$, 'una mención larguísima');
select lives_ok($$select count(*) from private.mentioned_usernames(repeat('@', 20000))$$, 'arrobas seguidas');
select lives_ok($$select count(*) from private.mentioned_usernames(repeat('> ', 9990) || '```@')$$, 'citas anidadas');
select lives_ok($$select count(*) from private.mentioned_usernames(repeat(E'@\n', 10000))$$, 'miles de líneas');
select lives_ok($$select count(*) from private.mentioned_usernames(repeat('`@', 10000))$$, 'comillas sueltas');
set local statement_timeout = 0;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-0000000000b1', 'ana@prueba.invalid', '{"full_name": "Pgtap Ana"}'),
  ('00000000-0000-4000-8000-0000000000b2', 'beto@prueba.invalid', '{"full_name": "Pgtap Beto"}'),
  ('00000000-0000-4000-8000-0000000000b3', 'caro@prueba.invalid', '{"full_name": "Pgtap Caro"}'),
  ('00000000-0000-4000-8000-0000000000b4', 'pendiente@prueba.invalid', '{"full_name": "Pgtap Pendiente"}');
update profiles set status = 'active' where id in ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000000000b2', '00000000-0000-4000-8000-0000000000b3');

create temp table ids (key text primary key, id bigint);
grant all on ids to public;
-- Avisos de las cuentas de esta prueba: "caro mention".
create function pg_temp.notices(source_post bigint, source_reply bigint) returns text language sql security definer as $$
  select coalesce(string_agg(split_part(p.username, '.', 2) || ' ' || n.kind, ', ' order by p.username), '')
  from public.notifications n join public.profiles p on p.id = n.user_id
  where n.post_id = source_post and n.reply_id is not distinct from source_reply;
$$;
grant execute on function pg_temp.notices(bigint, bigint) to authenticated;

-- En una publicación
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000b1", "role": "authenticated"}';
insert into ids select 'pregunta', public.create_post('question', 'Prueba con menciones', 'Hola @pgtap.beto, @pgtap.beto y @pgtap.ana', (select id from public.categories where name = 'Otros'));
select is(pg_temp.notices((select id from ids where key = 'pregunta'), null), 'beto mention', 'avisa una vez a quien se menciona, y no a quien escribe');
select lives_ok($$select public.create_post('question', 'Prueba con desconocidos', 'Hola @nadie.con.este.usuario y @pgtap.pendiente', (select id from public.categories where name = 'Otros'))$$, 'mencionar a quien no existe no impide publicar');
reset role;
select is_empty($$select 1 from notifications where user_id = '00000000-0000-4000-8000-0000000000b4'$$, 'una cuenta sin aprobar no recibe avisos');
set local role authenticated;

-- Al editar
select public.update_post((select id from ids where key = 'pregunta'), 'Prueba con menciones', 'Hola @pgtap.beto y @pgtap.caro', (select id from public.categories where name = 'Otros'));
select is(pg_temp.notices((select id from ids where key = 'pregunta'), null), 'beto mention, caro mention', 'al editar avisa solo a la persona nueva');
select public.update_post((select id from ids where key = 'pregunta'), 'Prueba con menciones', 'Ya no hay menciones', (select id from public.categories where name = 'Otros'));
select public.update_post((select id from ids where key = 'pregunta'), 'Prueba con menciones', 'Otra vez @pgtap.beto', (select id from public.categories where name = 'Otros'));
select is(pg_temp.notices((select id from ids where key = 'pregunta'), null), 'beto mention, caro mention', 'quitar y volver a poner una mención no avisa de nuevo');

-- En respuestas y comentarios
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000b2", "role": "authenticated"}';
insert into ids select 'respuesta', public.create_reply((select id from ids where key = 'pregunta'), 'Mira esto, @pgtap.ana. También @pgtap.caro');
select is(pg_temp.notices((select id from ids where key = 'pregunta'), (select id from ids where key = 'respuesta')), 'ana answer, caro mention', 'si además le responde, recibe un solo aviso, el de la respuesta');
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000b3", "role": "authenticated"}';
insert into ids select 'comentario', public.create_reply((select id from ids where key = 'pregunta'), 'De acuerdo, @pgtap.beto y @pgtap.ana', (select id from ids where key = 'respuesta'));
select is(pg_temp.notices((select id from ids where key = 'pregunta'), (select id from ids where key = 'comentario')), 'ana mention, beto comment', 'igual en un comentario');
insert into ids select 'simple', public.create_reply((select id from ids where key = 'pregunta'), 'Sin nadie', (select id from ids where key = 'respuesta'));
select public.update_reply((select id from ids where key = 'simple'), 'Ahora con @pgtap.ana');
select is(pg_temp.notices((select id from ids where key = 'pregunta'), (select id from ids where key = 'simple')), 'ana mention, beto comment', 'al agregar una mención a un mensaje se avisa');

-- Al eliminar
select public.delete_reply((select id from ids where key = 'comentario'));
select is(pg_temp.notices((select id from ids where key = 'pregunta'), (select id from ids where key = 'comentario')), '', 'al eliminar el mensaje desaparecen sus avisos');

-- Se leen con las mismas reglas
set local request.jwt.claims = '{"sub": "00000000-0000-4000-8000-0000000000b2", "role": "authenticated"}';
select results_eq($$select kind::text from public.notifications where post_id = (select id from ids where key = 'pregunta') order by id$$, array['mention', 'comment'], 'cada persona ve solo sus menciones');
select throws_ok($$select private.mentioned_usernames('@ana')$$, '42501', null, 'la función interna no se puede llamar');
reset role;

-- Ambos textos aceptan el máximo de caracteres
set local role authenticated;
select lives_ok($$select public.create_post('contribution', 'Prueba larga', rpad('@pgtap.ana ', 20000, '@pgtap.caro '), (select id from public.categories where name = 'Otros'))$$, 'un texto lleno de menciones se publica');
reset role;
select is((select count(*) from notifications n join posts p on p.id = n.post_id where p.title = 'Prueba larga'), 2::bigint, 'y avisa una vez a cada persona');

-- La publicación se puede eliminar
set local role authenticated;
select lives_ok($$select public.delete_post((select id from public.posts where title = 'Prueba larga'))$$, 'los avisos no impiden eliminar la publicación');
reset role;
select is_empty($$select 1 from notifications n where not exists (select 1 from posts p where p.id = n.post_id)$$, 'y se van con ella');
select has_trigger('public', 'replies', 'notify_reply_mentions', 'el trigger de menciones corre después de notify_reply');

select * from finish();
rollback;

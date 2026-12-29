-- Avisos por menciones con @usuario (RF-028).

-- Usuarios que nombra un texto en Markdown, existan o no. Reconoce lo mismo que
-- src/lib/markdown-mentions.ts, que es lo que se muestra como enlace: ignora
-- código, direcciones web y correos, y no toma el punto final de una frase.
create function private.mentioned_usernames(body text)
returns setof text
language plpgsql
immutable
set search_path = ''
as $$
declare
  line text;
  fence text;
begin
  for line in select string_to_table($1, E'\n') loop
    if line ~ '```|~~~' then
      if fence is null then
        fence := substring(
          line from '^\s*(?:>\s*)*(?:(?:[-+*]|\d{1,9}[.)])\s+)*(`{3,}(?=[^`]*$)|~{3,})');
      elsif line ~ '^\s*(?:>\s*)*(?:`{3,}|~{3,})\s*$' and strpos(line, fence) > 0 then
        fence := null;
        continue;
      end if;
    end if;
    continue when fence is not null or strpos(line, '@') = 0;

    line := regexp_replace(line, '`+[^`]+`+|https?://\S+', ' ', 'g');
    return query
      select lower(mention[1])
      from regexp_matches(
        line,
        '(?<![[:alnum:]@/.+-])@([a-z0-9]+(?:\.[a-z0-9]+)*)(?![[:alnum:]@]|[._/-][[:alnum:]])',
        'gi'
      ) as mention;
  end loop;
end;
$$;

-- Avisa a quien se menciona. Si esa persona ya tiene un aviso de este texto,
-- porque también le responde o porque ya se la mencionaba, no recibe otro.
create function private.notify_mentions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  source_post_id bigint;
  source_reply_id bigint;
begin
  if tg_table_name = 'posts' then
    source_post_id := new.id;
  else
    source_post_id := new.post_id;
    source_reply_id := new.id;
  end if;

  insert into public.notifications (user_id, kind, post_id, reply_id)
  select p.id, 'mention', source_post_id, source_reply_id
  from public.profiles p
  where p.username in (select private.mentioned_usernames(new.body))
    and p.id <> new.author_id
    and p.status = 'active'
  on conflict on constraint notifications_source_key do nothing;
  return null;
end;
$$;

revoke all on function
  private.mentioned_usernames(text),
  private.notify_mentions()
from public, anon, authenticated, service_role;

create trigger notify_mentions
  after insert or update of body on public.posts
  for each row when (new.body like '%@%')
  execute function private.notify_mentions();

-- Los triggers se ejecutan por orden alfabético: este va después de
-- notify_reply, para que el aviso de una respuesta diga que es una respuesta.
create trigger notify_reply_mentions
  after insert or update of body on public.replies
  for each row when (new.body like '%@%')
  execute function private.notify_mentions();

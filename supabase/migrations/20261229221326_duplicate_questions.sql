-- Preguntas duplicadas (RF-032): un administrador indica cuál era la original,
-- para medir las preguntas repetidas y llevar a quien lee a esa.

alter table public.posts
  add column duplicate_of bigint references public.posts (id) on delete set null,
  add constraint posts_duplicate_only_in_questions
    check (duplicate_of is null or kind = 'question'),
  add constraint posts_duplicate_of_another check (duplicate_of <> id);

create index posts_duplicate_of_idx on public.posts (duplicate_of)
  where duplicate_of is not null;

grant select (duplicate_of) on public.posts to authenticated;

-- Sin original, quita la marca.
create function private.set_duplicate(p_post_id bigint, p_original_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();

  -- En orden, para que dos administradores a la vez no se traben entre sí.
  perform 1 from public.posts
  where id in (p_post_id, p_original_id) or duplicate_of = p_post_id
  order by id
  for no key update;

  perform 1 from public.posts where id = p_post_id and kind = 'question';
  if not found then
    raise no_data_found using message = 'La pregunta no existe';
  end if;

  if p_original_id is not null then
    -- Una original no es a su vez duplicada: así no hay cadenas ni ciclos.
    perform 1 from public.posts
    where id = p_original_id
      and id <> p_post_id
      and kind = 'question'
      and duplicate_of is null;
    if not found then
      raise invalid_parameter_value using message = 'La original no es válida';
    end if;

    -- Las que eran duplicadas de esta lo son ahora de la original.
    update public.posts set duplicate_of = p_original_id
    where duplicate_of = p_post_id;
  end if;

  update public.posts set duplicate_of = p_original_id where id = p_post_id;
end;
$$;

create function public.set_duplicate(
  post_id bigint,
  original_id bigint default null
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.set_duplicate(post_id, original_id);
$$;

revoke all on function
  private.set_duplicate(bigint, bigint),
  public.set_duplicate(bigint, bigint)
from public, anon, service_role;
grant execute on function
  private.set_duplicate(bigint, bigint),
  public.set_duplicate(bigint, bigint)
to authenticated;

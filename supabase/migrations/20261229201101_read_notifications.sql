-- Marcar avisos como leídos (RF-029).

-- Uno propio. Si ya estaba leído o ya no existe, no hay nada que hacer.
create function private.mark_notification_read(p_notification_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_active();

  update public.notifications
  set read_at = now()
  where id = p_notification_id
    and user_id = (select auth.uid())
    and read_at is null;
end;
$$;

-- Todos los propios hasta ese, para no marcar uno que llegó después de abrir
-- la página y que la persona no ha visto.
create function private.mark_all_notifications_read(p_up_to bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.assert_active();

  update public.notifications
  set read_at = now()
  where id <= p_up_to
    and user_id = (select auth.uid())
    and read_at is null;
end;
$$;

create function public.mark_notification_read(notification_id bigint)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.mark_notification_read(notification_id);
$$;

create function public.mark_all_notifications_read(up_to bigint)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.mark_all_notifications_read(up_to);
$$;

revoke all on function
  private.mark_notification_read(bigint),
  private.mark_all_notifications_read(bigint),
  public.mark_notification_read(bigint),
  public.mark_all_notifications_read(bigint)
from public, anon, service_role;

grant execute on function
  private.mark_notification_read(bigint),
  private.mark_all_notifications_read(bigint),
  public.mark_notification_read(bigint),
  public.mark_all_notifications_read(bigint)
to authenticated;

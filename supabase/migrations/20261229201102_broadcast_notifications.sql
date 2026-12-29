-- Contador de avisos en tiempo real (RF-029).

-- Cada persona escucha solo su canal, "notifications:<cuenta>". Sin una regla
-- de escritura, nadie puede enviar mensajes desde el navegador.
create policy "Listen to own notifications if active" on realtime.messages
  for select to authenticated
  using (
    extension = 'broadcast'
    and (select realtime.topic()) = 'notifications:' || (select auth.uid())::text
    and (select private.is_active())
  );

-- Solo dice que hay algo nuevo; el contenido se lee con las reglas de acceso.
-- Si el envío falla queda una advertencia, y el aviso se guarda igual.
create function private.broadcast_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform realtime.send(
    '{}'::jsonb, 'created', 'notifications:' || new.user_id::text, true);
  return null;
end;
$$;

revoke all on function private.broadcast_notification()
from public, anon, authenticated, service_role;

create trigger broadcast_notification
  after insert on public.notifications
  for each row execute function private.broadcast_notification();

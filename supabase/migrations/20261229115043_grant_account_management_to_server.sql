-- El servidor, con la clave secreta, consulta las cuentas y cambia su estado
-- y su rol. No necesita modificar ningún otro dato del perfil.
grant select, update (role, status) on public.profiles to service_role;

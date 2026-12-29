-- El servidor, con la clave secreta, borra las etiquetas que crean las pruebas.
-- Una etiqueta en uso no se puede borrar: post_tags lo impide.
grant select, delete on public.tags to service_role;

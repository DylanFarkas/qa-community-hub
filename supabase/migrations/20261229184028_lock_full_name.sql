-- El nombre identifica a cada persona: cambiarlo permitiría hacerse pasar por
-- otra. Desde la API solo se edita el cargo.
revoke update (full_name) on public.profiles from authenticated;

-- El cargo aparece junto al nombre, así que tampoco admite caracteres de
-- control ni invisibles.
alter table public.profiles
  add constraint profiles_job_title_visible
    check (job_title !~ '[[:cntrl:]\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]');

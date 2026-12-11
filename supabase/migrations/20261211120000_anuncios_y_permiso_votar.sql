-- Anuncios: los admins publican un anuncio (título + texto) que aparece arriba en Inicio por 7 días
-- y les llega como aviso a todos. Y los admins eligen quién puede votar las fotos.
alter type tipo_notificacion add value if not exists 'anuncio';

-- ---------- Quién vota fotos ----------
alter table public.perfiles add column if not exists puede_votar_fotos boolean not null default true;

create or replace function public.cambiar_puede_votar_fotos(p_perfil_id uuid, p_valor boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'NO_AUTORIZADO'; end if;
  update perfiles set puede_votar_fotos = p_valor where id = p_perfil_id;
  if not found then raise exception 'PERFIL_INEXISTENTE'; end if;
end $$;
revoke execute on function public.cambiar_puede_votar_fotos(uuid, boolean) from public, anon;
grant execute on function public.cambiar_puede_votar_fotos(uuid, boolean) to authenticated;

create or replace function public.puntuar(p_clave text, p_puntaje int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'SIN_SESION'; end if;
  if not coalesce((select puede_votar_fotos from perfiles where id = auth.uid()), false) then
    raise exception 'NO_PUEDE_VOTAR';
  end if;
  if p_puntaje is null or p_puntaje < 1 or p_puntaje > 10 then raise exception 'PUNTAJE'; end if;
  if p_clave is distinct from clave_del_turno(now()) then raise exception 'NO_ES_LA_ACTUAL'; end if;
  insert into fotos_puntajes (clave, perfil_id, puntaje) values (p_clave, auth.uid(), p_puntaje)
  on conflict (clave, perfil_id) do nothing;
  if not found then raise exception 'YA_VOTASTE'; end if;
end $$;

-- ---------- Anuncios ----------
create table public.anuncios (
  id        bigserial primary key,
  autor_id  uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  titulo    text not null check (char_length(btrim(titulo)) between 1 and 80),
  texto     text not null default '' check (char_length(texto) <= 500),
  creado_en timestamptz not null default now(),
  vence_en  timestamptz not null default now() + interval '7 days'
);
alter table public.anuncios enable row level security;
create policy "anuncios: ver" on public.anuncios for select to authenticated using (true);
create policy "anuncios: publicar (admin)" on public.anuncios for insert to authenticated
  with check (autor_id = auth.uid() and public.es_admin());
create policy "anuncios: borrar (admin)" on public.anuncios for delete to authenticated
  using (public.es_admin());

create or replace function public.avisar_anuncio()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into notificaciones (perfil_id, tipo, titulo, cuerpo, url)
  select p.id, 'anuncio'::tipo_notificacion, '📢 ' || new.titulo,
         case when btrim(new.texto) = '' then 'Entrá a verlo.' else left(new.texto, 140) end, '/'
    from perfiles p
   where p.activo and p.id <> new.autor_id;
  return new;
end $$;
create trigger avisar_anuncio after insert on public.anuncios
  for each row execute function public.avisar_anuncio();

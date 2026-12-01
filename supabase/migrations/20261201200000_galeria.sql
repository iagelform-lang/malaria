-- Galería: cada uno sube fotos y videos cortos. Lo que se sube entra a la rotación de Inicio antes que las fotos fijas
-- (de a una por turno, la más vieja primero). Los turnos quedan anotados en turnos_foto, así la app y los avisos
-- muestran siempre lo mismo. Los votos pasan a usar una clave: 'f:<número>' para las fijas y 'g:<id>' para la galería.
-- Las de la galería se votan cuando quieran; las fijas, solo durante su turno. El voto no se cambia, y los votos
-- se ven recién después de votar (las fijas que ya pasaron se ven completas).

create table public.galeria (
  id         uuid primary key default gen_random_uuid(),
  perfil_id  uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  tipo       text not null check (tipo in ('foto', 'video')),
  ruta       text not null unique,          -- archivo en el bucket "galeria" (<perfil>/<uuid>.jpg|mp4|mov|webm)
  portada    text,                          -- para los videos: un cuadro en .jpg (también va en el aviso)
  duracion_s numeric check (duracion_s is null or duracion_s <= 61),
  creado_en  timestamptz not null default now(),
  check (tipo = 'foto' or portada is not null)
);
create index galeria_creado_idx on public.galeria (creado_en);
alter table public.galeria enable row level security;
create policy "galeria: ver" on public.galeria for select to authenticated using (true);
create policy "galeria: subir lo propio" on public.galeria for insert to authenticated
  with check (perfil_id = auth.uid()
              and ruta like auth.uid()::text || '/%'
              and (portada is null or portada like auth.uid()::text || '/%'));
create policy "galeria: borrar lo propio o admin" on public.galeria for delete to authenticated
  using (perfil_id = auth.uid() or public.es_admin());
alter publication supabase_realtime add table public.galeria;

-- ---------- Turnos de foto ----------
create table public.turnos_foto (
  turno      int primary key,               -- turno contado desde el 20/11/2026 a las 9 (8 por día)
  tipo       text not null check (tipo in ('fija', 'galeria')),
  pos        int,                           -- fija: posición en la lista de fotos fijas
  galeria_id uuid references public.galeria(id) on delete set null,
  creado_en  timestamptz not null default now()
);
alter table public.turnos_foto enable row level security;
create policy "turnos_foto: ver" on public.turnos_foto for select to authenticated using (true);

create or replace function public.turno_global(p_ahora timestamptz default now())
returns int language plpgsql immutable as $$
declare
  v_local timestamp := p_ahora at time zone 'America/Argentina/Buenos_Aires';
  v_hora  int := extract(hour from v_local)::int;
  v_dia   int := v_local::date - date '2026-11-20';  -- INICIO_ROTACION
begin
  if v_hora < 9 or v_dia < 0 then return null; end if;  -- de noche no hay foto
  return v_dia * 8 + (v_hora - 9) / 2;
end $$;

-- foto fija en una posición de la lista (mismo orden que FOTOS_UNICAS en lib/cuentaRegresiva.ts)
create or replace function public.foto_fija(p_pos int)
returns int language plpgsql immutable as $$
declare
  v_fotos int[] := array[39, 82, 57, 24, 53, 32, 102, 91, 86, 78, 52, 33, 21, 49, 54, 10, 88, 77, 93, 51, 94, 3, 63, 56, 26, 90, 17, 67, 59, 42, 15, 92, 69, 58, 74, 48, 44, 68, 7, 41, 75, 79, 71, 37, 66, 98, 18, 50, 60, 40, 31, 19, 95, 34, 84, 47, 1, 36, 87, 45, 16, 38, 29, 61, 46, 101, 4, 35, 97, 5, 8, 9, 72, 2, 22, 89, 55, 81, 6, 73, 12, 20, 43, 100, 104, 152, 177, 226, 130, 259, 237, 76, 143, 263, 307, 160, 272, 232, 249, 212, 85, 224, 128, 27, 174, 149, 165, 305, 208, 273, 194, 250, 62, 300, 202, 186, 120, 171, 124, 166, 275, 168, 115, 181, 196, 173, 215, 302, 227, 309, 211, 251, 189, 80, 206, 222, 256, 106, 118, 163, 279, 161, 295, 151, 147, 243, 311, 178, 268, 231, 301, 105, 264, 204, 134, 188, 207, 110, 193, 313, 230, 253, 203, 150, 271, 108, 238, 123, 239, 83, 258, 278, 283, 298, 220, 154, 281, 158, 299, 155, 197, 144, 262, 187, 210, 136, 156, 14, 153, 294, 218, 169, 270, 286, 119, 214, 109, 285, 308, 205, 234, 180, 113, 159, 216, 261, 241, 127, 179, 199, 280, 265, 175, 312, 284, 245, 242, 117, 184, 129, 293, 314, 303, 133, 70, 236, 246, 176, 255, 157, 190, 260, 240, 254, 290, 96, 228, 252, 164, 162, 125, 209, 116, 146, 274, 103, 292, 121, 64, 195, 183, 221, 219, 135, 247, 111, 288, 244, 310, 28, 217, 315, 304, 145, 112, 266, 114, 225, 296, 223, 140, 297, 200, 269, 248, 131, 99, 276, 137, 289, 107, 126, 198, 141, 142, 122, 233, 257, 282, 139, 132, 148, 138, 291, 191, 287, 267, 172, 65, 182, 201, 306, 192, 170, 167, 213, 235, 277, 185, 229];
begin
  return v_fotos[(p_pos % array_length(v_fotos, 1)) + 1];
end $$;

-- posición fija "de fórmula" de un turno (la cuenta que se usaba antes de anotar los turnos)
create or replace function public.pos_de_formula(p_t int)
returns int language sql immutable as $$
  select case when p_t < 85 then p_t when p_t < 88 then 2 * p_t - 85 else p_t + 3 end;
$$;

-- Anota qué sale en el turno actual (si no estaba): primero lo subido a la galería que todavía no salió, si no, la fija que sigue
create or replace function public.asignar_turno(p_ahora timestamptz default now())
returns void language plpgsql security definer set search_path = public as $$
declare
  v_t   int := turno_global(p_ahora);
  v_gal uuid;
  v_pos int;
begin
  if v_t is null or exists (select 1 from turnos_foto where turno = v_t) then return; end if;
  select g.id into v_gal from galeria g
   where not exists (select 1 from turnos_foto t where t.galeria_id = g.id)
     and g.creado_en <= p_ahora
   order by g.creado_en, g.id limit 1;
  if v_gal is not null then
    insert into turnos_foto (turno, tipo, galeria_id) values (v_t, 'galeria', v_gal) on conflict do nothing;
  else
    select max(pos) + 1 into v_pos from turnos_foto where tipo = 'fija';
    insert into turnos_foto (turno, tipo, pos) values (v_t, 'fija', coalesce(v_pos, pos_de_formula(v_t))) on conflict do nothing;
  end if;
end $$;

-- Lo que sale ahora (anotándolo si hacía falta). Vacío de noche.
create or replace function public.media_del_turno(p_ahora timestamptz default now())
returns table (clave text, tipo text, foto int, galeria_id uuid, ruta text, portada text, perfil_id uuid)
language plpgsql security definer set search_path = public as $$
declare
  v_t int := turno_global(p_ahora);
begin
  if v_t is null then return; end if;
  perform asignar_turno(p_ahora);
  return query
    select case when t.tipo = 'fija' then 'f:' || foto_fija(t.pos) else 'g:' || t.galeria_id end,
           case when t.tipo = 'fija' then 'foto' else g.tipo end,
           case when t.tipo = 'fija' then foto_fija(t.pos) end,
           t.galeria_id, g.ruta, g.portada, g.perfil_id
      from turnos_foto t left join galeria g on g.id = t.galeria_id
     where t.turno = v_t and (t.tipo = 'fija' or g.id is not null);
end $$;

-- Clave de lo que sale ahora, sin anotar nada (para las reglas de lectura de votos)
create or replace function public.clave_del_turno(p_ahora timestamptz default now())
returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select case when t.tipo = 'fija' then 'f:' || foto_fija(t.pos) else 'g:' || t.galeria_id end
       from turnos_foto t where t.turno = turno_global(p_ahora)),
    case when turno_global(p_ahora) is not null then 'f:' || foto_fija(pos_de_formula(turno_global(p_ahora))) end);
$$;

revoke execute on function public.asignar_turno(timestamptz) from public, anon, authenticated;
revoke execute on function public.media_del_turno(timestamptz) from public, anon;
grant execute on function public.media_del_turno(timestamptz) to authenticated;
revoke execute on function public.clave_del_turno(timestamptz) from public, anon;
grant execute on function public.clave_del_turno(timestamptz) to authenticated;

-- ---------- Votos por clave ----------
drop policy if exists "fotos_puntajes: leer" on public.fotos_puntajes;
drop function if exists public.puntuar_foto(int, int);
drop function if exists public.ya_vote_foto(int);
drop function if exists public.cantidad_votos_foto(int);
drop function if exists public.foto_del_momento(timestamptz);

alter table public.fotos_puntajes add column clave text;
update public.fotos_puntajes set clave = 'f:' || foto;
alter table public.fotos_puntajes alter column clave set not null;
alter table public.fotos_puntajes drop constraint fotos_puntajes_pkey;
alter table public.fotos_puntajes drop column foto;
alter table public.fotos_puntajes add primary key (clave, perfil_id);
alter table public.fotos_puntajes add constraint fotos_puntajes_clave check (clave ~ '^(f:[0-9]+|g:[0-9a-f-]{36})$');

create or replace function public.ya_vote(p_clave text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from fotos_puntajes where clave = p_clave and perfil_id = auth.uid());
$$;
create or replace function public.cantidad_votos(p_clave text)
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from fotos_puntajes where clave = p_clave;
$$;
revoke execute on function public.ya_vote(text) from public, anon;
grant execute on function public.ya_vote(text) to authenticated;
revoke execute on function public.cantidad_votos(text) from public, anon;
grant execute on function public.cantidad_votos(text) to authenticated;

-- se ven: los tuyos y los de las fotos que votaste; las fijas que ya pasaron, completas
create policy "fotos_puntajes: leer" on public.fotos_puntajes for select to authenticated
  using (ya_vote(clave) or (clave like 'f:%' and clave is distinct from clave_del_turno(now())));

create or replace function public.puntuar(p_clave text, p_puntaje int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'SIN_SESION'; end if;
  if p_puntaje is null or p_puntaje < 1 or p_puntaje > 10 then raise exception 'PUNTAJE'; end if;
  if p_clave like 'g:%' then
    if not exists (select 1 from galeria where 'g:' || id = p_clave) then raise exception 'FOTO_INEXISTENTE'; end if;
  elsif p_clave is distinct from clave_del_turno(now()) then
    raise exception 'NO_ES_LA_ACTUAL';
  end if;
  insert into fotos_puntajes (clave, perfil_id, puntaje) values (p_clave, auth.uid(), p_puntaje)
  on conflict (clave, perfil_id) do nothing;
  if not found then raise exception 'YA_VOTASTE'; end if;
end $$;
revoke execute on function public.puntuar(text, int) from public, anon;
grant execute on function public.puntuar(text, int) to authenticated;

-- al borrar algo de la galería se van sus votos
create or replace function public.galeria_borrar_votos()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from fotos_puntajes where clave = 'g:' || old.id;
  return old;
end $$;
create trigger galeria_borrar_votos after delete on public.galeria
  for each row execute function public.galeria_borrar_votos();

-- ---------- Avisos: lo que sale en cada turno ----------
create or replace function public.avisar_cuenta_regresiva(p_ahora timestamptz default now())
returns int language plpgsql security definer set search_path = public as $$
declare
  v_primer int := 32;  -- PRIMER_DIA
  v_local  timestamp := p_ahora at time zone 'America/Argentina/Buenos_Aires';
  v_hoy    date := v_local::date;
  v_hora   int := extract(hour from v_local)::int;
  v_turno  int;
  v_m      record;
  v_f      fechas_especiales%rowtype;
  v_inicio date;
  v_faltan int;
  v_titulo text;
  v_imagen text;
  v_n      int;
begin
  if turno_global(p_ahora) is null then return 0; end if;  -- de noche no hay foto
  v_turno := (v_hora - 9) / 2;
  -- un solo aviso por turno de foto
  if exists (select 1 from notificaciones where tipo = 'cuenta'
             and creado_en >= ((v_hoy + make_interval(hours => 9 + v_turno * 2)) at time zone 'America/Argentina/Buenos_Aires')) then
    return 0;
  end if;
  select * into v_m from media_del_turno(p_ahora) limit 1;
  if not found then return 0; end if;

  if v_m.tipo = 'video' or v_m.foto is null then
    v_titulo := case when v_m.tipo = 'video' then '🎬 Video de ' else '📸 Foto de ' end
                || coalesce((select apodo from perfiles where id = v_m.perfil_id), 'alguien');
    v_imagen := 'https://hncmkenucegeahmpiecr.supabase.co/storage/v1/object/public/galeria/' || coalesce(v_m.portada, v_m.ruta);
  else
    v_titulo := '📸 Foto nueva';
    v_imagen := '/cr-db6d31288d68/' || lpad(v_m.foto::text, greatest(2, length(v_m.foto::text)), '0') || '.jpg';
  end if;

  select * into v_f from fechas_especiales where nombre ilike '%malariaso%' order by id limit 1;
  if found then
    v_inicio := make_date(extract(year from v_hoy)::int, v_f.mes, v_f.dia);
    if v_inicio + (greatest(v_f.duracion_dias, 1) - 1) < v_hoy then
      v_inicio := make_date(extract(year from v_hoy)::int + 1, v_f.mes, v_f.dia);
    end if;
    v_faltan := v_inicio - v_hoy;
    if extract(year from v_inicio) <> 2026 then v_titulo := v_titulo || ' · Recuerdos del grupo';  -- ANIO_EVENTO
    elsif v_faltan < 0 then v_titulo := v_titulo || ' · ¡Arrancó ' || v_f.nombre || '!';
    elsif v_faltan = 0 then v_titulo := v_titulo || ' · ¡Hoy arranca ' || v_f.nombre || '!';
    elsif v_faltan = 1 then v_titulo := v_titulo || ' · Falta 1 día para ' || v_f.nombre;
    elsif v_faltan <= v_primer then v_titulo := v_titulo || ' · Faltan ' || v_faltan || ' días para ' || v_f.nombre;
    else v_titulo := v_titulo || ' · Recuerdos del grupo';
    end if;
  else
    v_titulo := v_titulo || ' · Recuerdos del grupo';
  end if;

  insert into notificaciones (perfil_id, tipo, titulo, cuerpo, url, imagen)
  select p.id, 'cuenta', v_titulo,
         case when v_m.tipo = 'video' then 'Entrá a verlo.' else 'Entrá a verla.' end, '/', v_imagen
  from perfiles p
  where p.activo;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

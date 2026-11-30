-- Llegadas sin depender de que el anfitrión esté:
-- 1) cualquiera que ya esté adentro puede escanear el QR de los que llegan;
-- 2) "Llegué": te anotás solo si tu celular está cerca de la casa del anfitrión (la del Mapa).

alter type public.origen_registro add value if not exists 'gps';

create or replace function public.puede_escanear(p_juntada_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.puede_gestionar(p_juntada_id)
      or exists (select 1 from asistencias a
                 where a.juntada_id = p_juntada_id and a.perfil_id = auth.uid() and a.salida is null);
$$;
revoke execute on function public.puede_escanear(uuid) from public, anon;
grant execute on function public.puede_escanear(uuid) to authenticated;

create or replace function public.registrar_escaneo(p_juntada_id uuid, p_token uuid)
returns table (r_accion text, r_perfil_id uuid, r_apodo text, r_duracion_min int)
language plpgsql security definer set search_path = public as $$
declare
  v_perfil_id   uuid;
  v_apodo       text;
  v_abierta_id  bigint;
  v_ultimo      timestamptz;
  v_dur         int;
begin
  if not puede_escanear(p_juntada_id) then
    raise exception 'NO_AUTORIZADO';
  end if;

  -- bloquea la juntada: serializa escaneos simultáneos
  perform 1 from juntadas where id = p_juntada_id and estado = 'activa' for update;
  if not found then
    raise exception 'JUNTADA_NO_ACTIVA';
  end if;

  select p.id, p.apodo into v_perfil_id, v_apodo
  from credenciales_qr c
  join perfiles p on p.id = c.perfil_id
  where c.token = p_token and p.activo;

  if v_perfil_id is null then
    raise exception 'QR_INVALIDO';
  end if;

  -- anti doble lectura: la cámara lee el mismo QR varias veces por segundo
  select max(greatest(a.entrada, coalesce(a.salida, a.entrada))) into v_ultimo
  from asistencias a
  where a.juntada_id = p_juntada_id and a.perfil_id = v_perfil_id;

  if v_ultimo is not null and now() - v_ultimo < interval '60 seconds' then
    return query select 'ignorado'::text, v_perfil_id, v_apodo, null::int;
    return;
  end if;

  select a.id into v_abierta_id
  from asistencias a
  where a.juntada_id = p_juntada_id and a.perfil_id = v_perfil_id and a.salida is null;

  if v_abierta_id is null then
    insert into asistencias (juntada_id, perfil_id, entrada_registrada_por)
    values (p_juntada_id, v_perfil_id, auth.uid());
    return query select 'entrada'::text, v_perfil_id, v_apodo, null::int;
  else
    update asistencias
       set salida = now(), origen_salida = 'qr', salida_registrada_por = auth.uid()
     where id = v_abierta_id
    returning duracion_min into v_dur;
    return query select 'salida'::text, v_perfil_id, v_apodo, v_dur;
  end if;
end $$;

-- Distancia en metros entre dos puntos
create or replace function public.metros_entre(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns double precision language sql immutable set search_path = public as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)));
$$;

create or replace function public.llegue_por_gps(p_juntada_id uuid, p_lat double precision, p_lng double precision)
returns int language plpgsql security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_casa casas%rowtype;
  v_dist double precision;
begin
  if v_uid is null or not exists (select 1 from perfiles where id = v_uid and activo) then
    raise exception 'NO_AUTORIZADO';
  end if;
  if p_lat is null or p_lng is null or abs(p_lat) > 90 or abs(p_lng) > 180 then
    raise exception 'UBICACION_INVALIDA';
  end if;
  perform 1 from juntadas where id = p_juntada_id and estado = 'activa' for update;
  if not found then raise exception 'JUNTADA_NO_ACTIVA'; end if;

  select c.* into v_casa from casas c join juntadas j on j.anfitrion_id = c.perfil_id where j.id = p_juntada_id;
  if not found then raise exception 'SIN_CASA'; end if;

  v_dist := metros_entre(p_lat, p_lng, v_casa.lat, v_casa.lng);
  if v_dist > 200 then
    raise exception 'LEJOS:%', round(v_dist)::int;
  end if;

  if exists (select 1 from asistencias where juntada_id = p_juntada_id and perfil_id = v_uid and salida is null) then
    return round(v_dist)::int;  -- ya estaba adentro
  end if;

  insert into asistencias (juntada_id, perfil_id, origen_entrada, entrada_registrada_por)
  values (p_juntada_id, v_uid, 'gps', v_uid);
  return round(v_dist)::int;
end $$;
revoke execute on function public.llegue_por_gps(uuid, double precision, double precision) from public, anon;
grant execute on function public.llegue_por_gps(uuid, double precision, double precision) to authenticated;

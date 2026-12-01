-- Lo que se sube a la galería ya no se cuela primero: se mezcla al azar con las fotos fijas.
-- En cada turno, la chance de que salga algo subido es (subidas pendientes) / (subidas pendientes + fijas que faltan en esta vuelta),
-- así lo subido queda repartido a lo largo de lo que falta. Las fijas siguen en orden, sin saltear.

create or replace function public.asignar_turno(p_ahora timestamptz default now())
returns void language plpgsql security definer set search_path = public as $$
declare
  v_t     int := turno_global(p_ahora);
  v_total int := 310;  -- cantidad de fotos fijas (largo de la lista en foto_fija)
  v_pos   int;
  v_pend  int;
  v_rest  int;
  v_gal   uuid;
begin
  if v_t is null or exists (select 1 from turnos_foto where turno = v_t) then return; end if;
  select coalesce(max(pos) + 1, pos_de_formula(v_t)) into v_pos from turnos_foto where tipo = 'fija';
  select count(*) into v_pend from galeria g
   where not exists (select 1 from turnos_foto t where t.galeria_id = g.id) and g.creado_en <= p_ahora;
  v_rest := v_total - (v_pos % v_total);
  if v_pend > 0 and random() < v_pend::float / (v_pend + v_rest) then
    select g.id into v_gal from galeria g
     where not exists (select 1 from turnos_foto t where t.galeria_id = g.id) and g.creado_en <= p_ahora
     order by random() limit 1;
    insert into turnos_foto (turno, tipo, galeria_id) values (v_t, 'galeria', v_gal) on conflict do nothing;
  else
    insert into turnos_foto (turno, tipo, pos) values (v_t, 'fija', v_pos) on conflict do nothing;
  end if;
end $$;
revoke execute on function public.asignar_turno(timestamptz) from public, anon, authenticated;

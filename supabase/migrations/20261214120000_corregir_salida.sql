-- Corregir a qué hora se fue alguien, aunque la juntada ya esté finalizada
-- (para cuando nadie le marcó la salida y quedó con la hora del cierre).
-- Solo el anfitrión o un admin. La hora tiene que estar entre su entrada y su salida actual.
create or replace function public.corregir_salida(p_asistencia_id bigint, p_hora timestamptz)
returns void language plpgsql security definer set search_path = public as $$
declare
  v asistencias%rowtype;
begin
  select * into v from asistencias where id = p_asistencia_id for update;
  if not found then raise exception 'ASISTENCIA_INEXISTENTE'; end if;
  if not puede_gestionar(v.juntada_id) then raise exception 'NO_AUTORIZADO'; end if;
  if v.salida is null then raise exception 'SIGUE_EN_LA_JUNTADA'; end if;
  if p_hora < v.entrada or p_hora > v.salida + interval '1 minute' then
    raise exception 'HORA_FUERA_DE_RANGO';
  end if;

  update asistencias
     set salida = least(p_hora, v.salida), origen_salida = 'manual', salida_registrada_por = auth.uid()
   where id = p_asistencia_id;
end $$;

revoke execute on function public.corregir_salida(bigint, timestamptz) from public, anon;
grant execute on function public.corregir_salida(bigint, timestamptz) to authenticated;

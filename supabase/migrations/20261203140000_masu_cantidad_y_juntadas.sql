-- +U (ex Masu): se puede sumar cualquier cantidad (de a medio porro, hasta 30 de una), y al terminar una juntada
-- a cada uno de los que estuvieron le llega "¿Cuántos porros te fumaste?". La respuesta queda atada a la juntada
-- (una por persona; puede ser 0).
alter type tipo_notificacion add value if not exists 'masu';

alter table public.masu add column juntada_id uuid references public.juntadas(id) on delete set null;
alter table public.masu drop constraint if exists masu_cantidad_check;
alter table public.masu add constraint masu_cantidad_check
  check (cantidad >= 0 and cantidad <= 30 and cantidad * 2 = floor(cantidad * 2) and (cantidad > 0 or juntada_id is not null));
create unique index masu_una_respuesta_por_juntada on public.masu (juntada_id, perfil_id) where juntada_id is not null;

drop policy if exists "masu: sumar" on public.masu;
create policy "masu: sumar" on public.masu for insert to authenticated
  with check (sumado_por = auth.uid()
              and exists (select 1 from public.perfiles p where p.id = perfil_id and p.activo)
              and (juntada_id is null
                   or (perfil_id = auth.uid()
                       and exists (select 1 from public.juntadas j where j.id = juntada_id and j.estado = 'finalizada')
                       and exists (select 1 from public.asistencias a where a.juntada_id = masu.juntada_id and a.perfil_id = auth.uid()))));

create or replace function public.avisar_masu_juntada()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('malaria.silencio', true), '') = '1' then return new; end if;
  if old.estado = 'activa' and new.estado = 'finalizada' then
    insert into notificaciones (perfil_id, juntada_id, tipo, titulo, cuerpo, url)
    select distinct a.perfil_id, new.id, 'masu'::tipo_notificacion,
           '🍃 ¿Cuántos porros te fumaste en ' || new.nombre || '?', 'Anotalo en +U.', '/masu'
      from asistencias a join perfiles p on p.id = a.perfil_id and p.activo
     where a.juntada_id = new.id;
  end if;
  return new;
end $$;
drop trigger if exists avisar_masu_juntada on public.juntadas;
create trigger avisar_masu_juntada after update of estado on public.juntadas
  for each row execute function public.avisar_masu_juntada();

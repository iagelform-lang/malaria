-- Galería oculta: lo que sube cada uno no se ve hasta que sale en Inicio (en su turno), y se vota solo en ese turno,
-- igual que las fotos fijas. Cada uno ve lo que subió él; los admins ven todo (para poder borrar algo que no va).

drop policy if exists "galeria: ver" on public.galeria;
create policy "galeria: ver lo propio, lo que ya salió o si sos admin" on public.galeria for select to authenticated
  using (perfil_id = auth.uid()
         or public.es_admin()
         or exists (select 1 from turnos_foto t where t.galeria_id = galeria.id and t.turno <= turno_global(now())));

-- los votos se ven después de votar; las fotos (fijas o subidas) que ya pasaron, completas
drop policy if exists "fotos_puntajes: leer" on public.fotos_puntajes;
create policy "fotos_puntajes: leer" on public.fotos_puntajes for select to authenticated
  using (ya_vote(clave) or clave is distinct from clave_del_turno(now()));

create or replace function public.puntuar(p_clave text, p_puntaje int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'SIN_SESION'; end if;
  if p_puntaje is null or p_puntaje < 1 or p_puntaje > 10 then raise exception 'PUNTAJE'; end if;
  if p_clave is distinct from clave_del_turno(now()) then raise exception 'NO_ES_LA_ACTUAL'; end if;
  insert into fotos_puntajes (clave, perfil_id, puntaje) values (p_clave, auth.uid(), p_puntaje)
  on conflict (clave, perfil_id) do nothing;
  if not found then raise exception 'YA_VOTASTE'; end if;
end $$;

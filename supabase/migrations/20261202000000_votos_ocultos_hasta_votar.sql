-- Los votos de la foto que está saliendo se ven recién después de votarla (antes, solo cuántos votaron).
-- Las fotos que ya pasaron se ven completas, con nombre.
drop policy if exists "fotos_puntajes: leer" on public.fotos_puntajes;
create policy "fotos_puntajes: leer" on public.fotos_puntajes for select to authenticated
  using (ya_vote(clave) or clave is distinct from clave_del_turno(now()));

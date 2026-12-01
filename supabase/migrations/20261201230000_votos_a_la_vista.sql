-- Los votos de cada foto se ven siempre, con nombre, aunque todavía no hayas votado (el voto sigue sin poder cambiarse).
drop policy if exists "fotos_puntajes: leer" on public.fotos_puntajes;
create policy "fotos_puntajes: leer" on public.fotos_puntajes for select to authenticated using (true);

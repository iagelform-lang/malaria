-- Puntaje de fotos: el voto ya no se puede cambiar, y los votos de la foto actual se ven recién después de votar.
-- Las fotos que ya pasaron se ven completas (en el ranking), aunque no las hayas votado.

create or replace function public.ya_vote_foto(p_foto int)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from fotos_puntajes where foto = p_foto and perfil_id = auth.uid());
$$;
revoke execute on function public.ya_vote_foto(int) from public, anon;
grant execute on function public.ya_vote_foto(int) to authenticated;

drop policy if exists "fotos_puntajes: leer" on public.fotos_puntajes;
create policy "fotos_puntajes: leer" on public.fotos_puntajes for select to authenticated
  using (foto is distinct from foto_del_momento(now()) or ya_vote_foto(foto));

-- cuántos votaron la foto (sin mostrar los puntajes), para el "Ya votaron 3"
create or replace function public.cantidad_votos_foto(p_foto int)
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from fotos_puntajes where foto = p_foto;
$$;
revoke execute on function public.cantidad_votos_foto(int) from public, anon;
grant execute on function public.cantidad_votos_foto(int) to authenticated;

create or replace function public.puntuar_foto(p_foto int, p_puntaje int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'SIN_SESION'; end if;
  if p_puntaje is null or p_puntaje < 1 or p_puntaje > 10 then raise exception 'PUNTAJE'; end if;
  if p_foto is distinct from foto_del_momento(now()) then raise exception 'NO_ES_LA_ACTUAL'; end if;
  insert into fotos_puntajes (foto, perfil_id, puntaje) values (p_foto, auth.uid(), p_puntaje)
  on conflict (foto, perfil_id) do nothing;
  if not found then raise exception 'YA_VOTASTE'; end if;
end $$;

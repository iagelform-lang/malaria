-- Puntaje de fotos (1 a 10): cada uno puntúa la foto que está saliendo ahora; se puede cambiar mientras dure su turno.
-- Los votos se ven con nombre. foto_del_momento() repite la cuenta de lib/cuentaRegresiva.ts (mismo orden de fotos).

create or replace function public.foto_del_momento(p_ahora timestamptz default now())
returns int language plpgsql stable security definer set search_path = public as $$
declare
  -- mismo orden que FOTOS_UNICAS en lib/cuentaRegresiva.ts
  v_fotos int[] := array[39, 82, 57, 24, 53, 32, 102, 91, 86, 78, 52, 33, 21, 49, 54, 10, 88, 77, 93, 51, 94, 3, 63, 56, 26, 90, 17, 67, 59, 42, 15, 92, 69, 58, 74, 48, 44, 68, 7, 41, 75, 79, 71, 37, 66, 98, 18, 50, 60, 40, 31, 19, 95, 34, 84, 47, 1, 36, 87, 45, 16, 38, 29, 61, 46, 101, 4, 35, 97, 5, 8, 9, 72, 2, 22, 89, 55, 81, 6, 73, 12, 20, 43, 100, 104, 152, 177, 226, 130, 259, 237, 76, 143, 263, 307, 160, 272, 232, 249, 212, 85, 224, 128, 27, 174, 149, 165, 305, 208, 273, 194, 250, 62, 300, 202, 186, 120, 171, 124, 166, 275, 168, 115, 181, 196, 173, 215, 302, 227, 309, 211, 251, 189, 80, 206, 222, 256, 106, 118, 163, 279, 161, 295, 151, 147, 243, 311, 178, 268, 231, 301, 105, 264, 204, 134, 188, 207, 110, 193, 313, 230, 253, 203, 150, 271, 108, 238, 123, 239, 83, 258, 278, 283, 298, 220, 154, 281, 158, 299, 155, 197, 144, 262, 187, 210, 136, 156, 14, 153, 294, 218, 169, 270, 286, 119, 214, 109, 285, 308, 205, 234, 180, 113, 159, 216, 261, 241, 127, 179, 199, 280, 265, 175, 312, 284, 245, 242, 117, 184, 129, 293, 314, 303, 133, 70, 236, 246, 176, 255, 157, 190, 260, 240, 254, 290, 96, 228, 252, 164, 162, 125, 209, 116, 146, 274, 103, 292, 121, 64, 195, 183, 221, 219, 135, 247, 111, 288, 244, 310, 28, 217, 315, 304, 145, 112, 266, 114, 225, 296, 223, 140, 297, 200, 269, 248, 131, 99, 276, 137, 289, 107, 126, 198, 141, 142, 122, 233, 257, 282, 139, 132, 148, 138, 291, 191, 287, 267, 172, 65, 182, 201, 306, 192, 170, 167, 213, 235, 277, 185, 229];
  v_local timestamp := p_ahora at time zone 'America/Argentina/Buenos_Aires';
  v_hora  int := extract(hour from v_local)::int;
  v_dia   int := v_local::date - date '2026-11-20';  -- INICIO_ROTACION
  v_t     int;
  v_p     int;
begin
  if v_hora < 9 or v_dia < 0 then return null; end if;  -- de noche no hay foto
  v_t := v_dia * 8 + (v_hora - 9) / 2;
  v_p := case when v_t < 85 then v_t when v_t < 88 then 2 * v_t - 85 else v_t + 3 end;  -- TURNO_DOBLE, FIN_DOBLE
  return v_fotos[(v_p % array_length(v_fotos, 1)) + 1];
end $$;
revoke execute on function public.foto_del_momento(timestamptz) from public, anon;
grant execute on function public.foto_del_momento(timestamptz) to authenticated;

create table public.fotos_puntajes (
  foto           int not null check (foto >= 0),
  perfil_id      uuid not null references public.perfiles(id) on delete cascade,
  puntaje        smallint not null check (puntaje between 1 and 10),
  actualizado_en timestamptz not null default now(),
  primary key (foto, perfil_id)
);
alter table public.fotos_puntajes enable row level security;
create policy "fotos_puntajes: leer" on public.fotos_puntajes for select to authenticated using (true);
-- se carga solo con puntuar_foto (que controla que sea la foto actual)

create or replace function public.puntuar_foto(p_foto int, p_puntaje int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'SIN_SESION'; end if;
  if p_puntaje is null or p_puntaje < 1 or p_puntaje > 10 then raise exception 'PUNTAJE'; end if;
  if p_foto is distinct from foto_del_momento(now()) then raise exception 'NO_ES_LA_ACTUAL'; end if;
  insert into fotos_puntajes (foto, perfil_id, puntaje) values (p_foto, auth.uid(), p_puntaje)
  on conflict (foto, perfil_id) do update set puntaje = excluded.puntaje, actualizado_en = now();
end $$;
revoke execute on function public.puntuar_foto(int, int) from public, anon;
grant execute on function public.puntuar_foto(int, int) to authenticated;

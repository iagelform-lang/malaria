-- Vuelve a 1 foto por turno desde el 1/12/2026 a las 9. Los 3 turnos dobles del 30/11 (19, 21 y 23 hs) quedan como fueron,
-- y las posiciones siguen corridas 3 lugares para no repetir. La cuenta regresiva sigue siendo solo para el Malariaso 2026.
-- Los turnos se cuentan desde el 20/11/2026 (igual que antes), así que las fotos de hoy no cambian.

create or replace function public.avisar_cuenta_regresiva(p_ahora timestamptz default now())
returns int language plpgsql security definer set search_path = public as $$
declare
  -- mismo orden que FOTOS_UNICAS en lib/cuentaRegresiva.ts
  v_fotos  int[] := array[39, 82, 57, 24, 53, 32, 102, 91, 86, 78, 52, 33, 21, 49, 54, 10, 88, 77, 93, 51, 94, 3, 63, 56, 26, 90, 17, 67, 59, 42, 15, 92, 69, 58, 74, 48, 44, 68, 7, 41, 75, 79, 71, 37, 66, 98, 18, 50, 60, 40, 31, 19, 95, 34, 84, 47, 1, 36, 87, 45, 16, 38, 29, 61, 46, 101, 4, 35, 97, 5, 8, 9, 72, 2, 22, 89, 55, 81, 6, 73, 12, 20, 43, 100, 104, 152, 177, 226, 130, 259, 237, 76, 143, 263, 307, 160, 272, 232, 249, 212, 85, 224, 128, 27, 174, 149, 165, 305, 208, 273, 194, 250, 62, 300, 202, 186, 120, 171, 124, 166, 275, 168, 115, 181, 196, 173, 215, 302, 227, 309, 211, 251, 189, 80, 206, 222, 256, 106, 118, 163, 279, 161, 295, 151, 147, 243, 311, 178, 268, 231, 301, 105, 264, 204, 134, 188, 207, 110, 193, 313, 230, 253, 203, 150, 271, 108, 238, 123, 239, 83, 258, 278, 283, 298, 220, 154, 281, 158, 299, 155, 197, 144, 262, 187, 210, 136, 156, 14, 153, 294, 218, 169, 270, 286, 119, 214, 109, 285, 308, 205, 234, 180, 113, 159, 216, 261, 241, 127, 179, 199, 280, 265, 175, 312, 284, 245, 242, 117, 184, 129, 293, 314, 303, 133, 70, 236, 246, 176, 255, 157, 190, 260, 240, 254, 290, 96, 228, 252, 164, 162, 125, 209, 116, 146, 274, 103, 292, 121, 64, 195, 183, 221, 219, 135, 247, 111, 288, 244, 310, 28, 217, 315, 304, 145, 112, 266, 114, 225, 296, 223, 140, 297, 200, 269, 248, 131, 99, 276, 137, 289, 107, 126, 198, 141, 142, 122, 233, 257, 282, 139, 132, 148, 138, 291, 191, 287, 267, 172, 65, 182, 201, 306, 192, 170, 167, 213, 235, 277, 185, 229];
  v_primer int := 32;  -- PRIMER_DIA
  v_local  timestamp := p_ahora at time zone 'America/Argentina/Buenos_Aires';
  v_hoy    date := v_local::date;
  v_hora   int := extract(hour from v_local)::int;
  v_dia    int := v_hoy - date '2026-11-20';  -- INICIO_ROTACION
  v_f      fechas_especiales%rowtype;
  v_inicio date;
  v_faltan int;
  v_turno  int;
  v_i      int;
  v_t      int;
  v_doble  boolean;
  v_titulo text;
  v_n      int;
begin
  if v_hora < 9 or v_dia < 0 then return 0; end if;  -- de noche no hay foto
  v_turno := (v_hora - 9) / 2;
  -- un solo aviso por turno de foto
  if exists (select 1 from notificaciones where tipo = 'cuenta'
             and creado_en >= ((v_hoy + make_interval(hours => 9 + v_turno * 2)) at time zone 'America/Argentina/Buenos_Aires')) then
    return 0;
  end if;
  v_t := v_dia * 8 + v_turno;  -- turno contado desde el inicio de la rotación
  v_doble := v_t >= 85 and v_t < 88;  -- TURNO_DOBLE, FIN_DOBLE
  v_i := (case when v_t < 85 then v_t when v_t < 88 then 2 * v_t - 85 else v_t + 3 end) % array_length(v_fotos, 1);

  v_titulo := '📸 Foto nueva · Recuerdos del grupo';
  select * into v_f from fechas_especiales where nombre ilike '%malariaso%' order by id limit 1;
  if found then
    v_inicio := make_date(extract(year from v_hoy)::int, v_f.mes, v_f.dia);
    if v_inicio + (greatest(v_f.duracion_dias, 1) - 1) < v_hoy then
      v_inicio := make_date(extract(year from v_hoy)::int + 1, v_f.mes, v_f.dia);
    end if;
    v_faltan := v_inicio - v_hoy;
    if extract(year from v_inicio) <> 2026 then null;  -- ANIO_EVENTO: el próximo todavía no tiene fecha
    elsif v_faltan < 0 then v_titulo := '📸 Foto nueva · ¡Arrancó ' || v_f.nombre || '!';
    elsif v_faltan = 0 then v_titulo := '📸 Foto nueva · ¡Hoy arranca ' || v_f.nombre || '!';
    elsif v_faltan = 1 then v_titulo := '📸 Foto nueva · Falta 1 día para ' || v_f.nombre;
    elsif v_faltan <= v_primer then v_titulo := '📸 Foto nueva · Faltan ' || v_faltan || ' días para ' || v_f.nombre;
    end if;
  end if;

  insert into notificaciones (perfil_id, tipo, titulo, cuerpo, url, imagen)
  select p.id, 'cuenta',
         case when v_doble then replace(v_titulo, '📸 Foto nueva', '📸 2 fotos nuevas') else v_titulo end,
         case when v_doble then 'Entrá a verlas (deslizá para la segunda).' else 'Entrá a verla.' end, '/',
         '/cr-db6d31288d68/' || lpad(v_fotos[v_i + 1]::text, greatest(2, length(v_fotos[v_i + 1]::text)), '0') || '.jpg'
  from perfiles p
  where p.activo;
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- Se saca el castigo por no votar la fecha: se devuelven todos los puntos restados.
drop function if exists public.castigar_sin_voto(timestamptz);
drop function if exists public.horas_castigables(timestamptz, timestamptz);
drop table if exists public.castigos_voto;

-- Respuestas a los comentarios de las fotos (un solo nivel: se responde a un comentario, no a una respuesta).
-- Cada uno sigue teniendo UN comentario propio por foto, pero puede responder todas las veces que quiera.
-- Las respuestas usan la misma tabla (y por lo tanto los mismos "me gusta", la misma regla de "ver después de votar").
-- Aviso: al autor del comentario y a los que ya respondieron en ese hilo (no a todo el grupo).
begin;

alter table public.fotos_comentarios
  add column respuesta_a bigint references public.fotos_comentarios(id) on delete cascade;
create index fotos_comentarios_respuesta_idx on public.fotos_comentarios (respuesta_a);

-- el "uno por persona" vale solo para comentarios, no para respuestas
alter table public.fotos_comentarios drop constraint fotos_comentarios_clave_perfil_id_key;
create unique index fotos_comentarios_uno_por_persona on public.fotos_comentarios (clave, perfil_id)
  where respuesta_a is null;

-- una respuesta queda en la misma foto que el comentario, y no se responde a una respuesta
create or replace function public.respuesta_valida()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_padre fotos_comentarios%rowtype;
begin
  if new.respuesta_a is null then return new; end if;
  select * into v_padre from fotos_comentarios where id = new.respuesta_a;
  if not found then raise exception 'COMENTARIO_INEXISTENTE'; end if;
  if v_padre.respuesta_a is not null then raise exception 'NO_SE_RESPONDE_RESPUESTA'; end if;
  -- en la foto de ahora, solo puede responder el que ya votó
  if v_padre.clave = clave_del_turno(now()) and not ya_vote(v_padre.clave) then
    raise exception 'VOTA_PRIMERO';
  end if;
  new.clave := v_padre.clave;
  return new;
end $$;
create trigger respuesta_valida before insert on public.fotos_comentarios
  for each row execute function public.respuesta_valida();

-- al editar, tampoco cambia a qué responde
create or replace function public.comentario_editado()
returns trigger language plpgsql as $$
begin
  new.clave := old.clave;
  new.perfil_id := old.perfil_id;
  new.creado_en := old.creado_en;
  new.respuesta_a := old.respuesta_a;
  new.editado_en := now();
  return new;
end $$;

create or replace function public.avisar_comentario()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_actual boolean := new.clave = clave_del_turno(now());
  v_apodo  text := coalesce((select apodo from perfiles where id = new.perfil_id), 'Alguien');
  v_imagen text;
  v_n      int;
  v_autor  uuid;
begin
  if new.clave like 'f:%' then
    v_n := substr(new.clave, 3)::int;
    v_imagen := '/cr-db6d31288d68/' || lpad(v_n::text, greatest(2, length(v_n::text)), '0') || '.jpg';
  else
    select 'https://hncmkenucegeahmpiecr.supabase.co/storage/v1/object/public/galeria/' || coalesce(g.portada, g.ruta)
      into v_imagen from galeria g where 'g:' || g.id = new.clave;
  end if;

  if new.respuesta_a is null then
    insert into notificaciones (perfil_id, tipo, titulo, cuerpo, url, imagen)
    select p.id, 'comentario'::tipo_notificacion,
           '💬 ' || v_apodo || ' comentó una foto',
           case when v_actual then 'Votá la foto de ahora para ver el comentario.' else left(new.texto, 140) end,
           case when v_actual then '/' else '/fotos/ranking' end,
           v_imagen
      from perfiles p
     where p.activo and p.id <> new.perfil_id;
  else
    select perfil_id into v_autor from fotos_comentarios where id = new.respuesta_a;
    insert into notificaciones (perfil_id, tipo, titulo, cuerpo, url, imagen)
    select p.id, 'comentario'::tipo_notificacion,
           case when p.id = v_autor then '↩️ ' || v_apodo || ' te respondió'
                else '↩️ ' || v_apodo || ' respondió en un comentario' end,
           left(new.texto, 140),
           case when v_actual then '/' else '/fotos/ranking' end,
           v_imagen
      from perfiles p
     where p.activo and p.id <> new.perfil_id
       and (p.id = v_autor
            or p.id in (select r.perfil_id from fotos_comentarios r where r.respuesta_a = new.respuesta_a));
  end if;
  return new;
end $$;

commit;

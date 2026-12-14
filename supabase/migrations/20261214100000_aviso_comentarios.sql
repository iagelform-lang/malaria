-- Aviso cuando alguien comenta una foto: les llega a todos menos al que comentó (se puede apagar en Avisos).
-- Si la foto es la que está saliendo ahora, el aviso no muestra el texto (los comentarios se ven después de votar).
alter type tipo_notificacion add value if not exists 'comentario';

create or replace function public.avisar_comentario()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_actual boolean := new.clave = clave_del_turno(now());
  v_apodo  text := coalesce((select apodo from perfiles where id = new.perfil_id), 'Alguien');
  v_imagen text;
  v_n      int;
begin
  if new.clave like 'f:%' then
    v_n := substr(new.clave, 3)::int;
    v_imagen := '/cr-db6d31288d68/' || lpad(v_n::text, greatest(2, length(v_n::text)), '0') || '.jpg';
  else
    select 'https://hncmkenucegeahmpiecr.supabase.co/storage/v1/object/public/galeria/' || coalesce(g.portada, g.ruta)
      into v_imagen from galeria g where 'g:' || g.id = new.clave;
  end if;

  insert into notificaciones (perfil_id, tipo, titulo, cuerpo, url, imagen)
  select p.id, 'comentario'::tipo_notificacion,
         '💬 ' || v_apodo || ' comentó una foto',
         case when v_actual then 'Votá la foto de ahora para ver el comentario.' else left(new.texto, 140) end,
         case when v_actual then '/' else '/fotos/ranking' end,
         v_imagen
    from perfiles p
   where p.activo and p.id <> new.perfil_id;
  return new;
end $$;
create trigger avisar_comentario after insert on public.fotos_comentarios
  for each row execute function public.avisar_comentario();

-- Comentarios en las fotos (uno por persona y foto, hasta 200 letras, se puede editar o borrar) y "me gusta" a los comentarios.
-- En la foto que está saliendo, los comentarios se ven recién después de votarla (igual que los votos).

create table public.fotos_comentarios (
  id          bigserial primary key,
  clave       text not null check (clave ~ '^(f:[0-9]+|g:[0-9a-f-]{36})$'),
  perfil_id   uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  texto       text not null check (char_length(btrim(texto)) between 1 and 200),
  creado_en   timestamptz not null default now(),
  editado_en  timestamptz,
  unique (clave, perfil_id)
);
create index fotos_comentarios_clave_idx on public.fotos_comentarios (clave);
alter table public.fotos_comentarios enable row level security;
create policy "comentarios: ver" on public.fotos_comentarios for select to authenticated
  using (perfil_id = auth.uid() or ya_vote(clave) or clave is distinct from clave_del_turno(now()));
create policy "comentarios: escribir el propio" on public.fotos_comentarios for insert to authenticated
  with check (perfil_id = auth.uid());
create policy "comentarios: editar el propio" on public.fotos_comentarios for update to authenticated
  using (perfil_id = auth.uid()) with check (perfil_id = auth.uid());
create policy "comentarios: borrar el propio o admin" on public.fotos_comentarios for delete to authenticated
  using (perfil_id = auth.uid() or public.es_admin());

-- al editar, solo cambia el texto (y queda marcado como editado)
create or replace function public.comentario_editado()
returns trigger language plpgsql as $$
begin
  new.clave := old.clave;
  new.perfil_id := old.perfil_id;
  new.creado_en := old.creado_en;
  new.editado_en := now();
  return new;
end $$;
create trigger comentario_editado before update on public.fotos_comentarios
  for each row execute function public.comentario_editado();

create table public.fotos_comentarios_likes (
  comentario_id bigint not null references public.fotos_comentarios(id) on delete cascade,
  perfil_id     uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  creado_en     timestamptz not null default now(),
  primary key (comentario_id, perfil_id)
);
alter table public.fotos_comentarios_likes enable row level security;
create policy "likes: ver" on public.fotos_comentarios_likes for select to authenticated using (true);
create policy "likes: dar el propio" on public.fotos_comentarios_likes for insert to authenticated
  with check (perfil_id = auth.uid()
              and exists (select 1 from public.fotos_comentarios c where c.id = comentario_id));
create policy "likes: sacar el propio" on public.fotos_comentarios_likes for delete to authenticated
  using (perfil_id = auth.uid());

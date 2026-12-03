-- Masu: cuántos porros consumió cada uno. Cualquiera le suma a cualquiera (+1 o +½); queda anotado quién lo sumó,
-- y cada uno puede deshacer lo que sumó él (los admins, cualquiera).

create table public.masu (
  id         bigserial primary key,
  perfil_id  uuid not null references public.perfiles(id) on delete cascade,   -- el que fumó
  cantidad   numeric(3,1) not null check (cantidad in (0.5, 1)),
  sumado_por uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  creado_en  timestamptz not null default now()
);
create index masu_perfil_idx on public.masu (perfil_id);
create index masu_creado_idx on public.masu (creado_en);
alter table public.masu enable row level security;
create policy "masu: ver" on public.masu for select to authenticated using (true);
create policy "masu: sumar" on public.masu for insert to authenticated
  with check (sumado_por = auth.uid()
              and exists (select 1 from public.perfiles p where p.id = perfil_id and p.activo));
create policy "masu: deshacer lo propio o admin" on public.masu for delete to authenticated
  using (sumado_por = auth.uid() or public.es_admin());
alter publication supabase_realtime add table public.masu;

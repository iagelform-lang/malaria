-- Bucket público "galeria" (las rutas llevan un id imposible de adivinar). No corre en el entorno de pruebas.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('galeria', 'galeria', true, 52428800, array['image/jpeg', 'video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do nothing;

create policy "galeria_ver_archivo" on storage.objects for select to authenticated
  using (bucket_id = 'galeria');
create policy "galeria_subir_archivo" on storage.objects for insert to authenticated
  with check (bucket_id = 'galeria' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "galeria_borrar_archivo" on storage.objects for delete to authenticated
  using (bucket_id = 'galeria' and (owner = auth.uid() or public.es_admin()));

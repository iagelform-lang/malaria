import { Suspense } from "react";
import { usuarioActual } from "@/lib/sesion";
import { IconoMasu } from "@/components/ui/IconoMasu";
import { Masu, type FilaMasu } from "@/components/masu/Masu";

export default function MasuPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3 pr-12">
        <span className="grid size-12 place-items-center rounded-2xl bg-green-600/15 text-green-600">
          <IconoMasu className="size-8" />
        </span>
        <div>
          <h1 className="text-2xl font-bold">Masu</h1>
          <p className="text-sm text-texto-suave">Cuántos porros se clavó cada uno</p>
        </div>
      </div>
      <Suspense
        fallback={
          <div className="flex flex-col gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-2xl bg-superficie" />
            ))}
          </div>
        }
      >
        <Contenido />
      </Suspense>
    </div>
  );
}

async function Contenido() {
  const { supabase, uid, esAdmin } = await usuarioActual();
  const [{ data: perfiles }, { data: filas }] = await Promise.all([
    supabase.from("perfiles").select("id, apodo, activo").order("apodo"),
    supabase.from("masu").select("id, perfil_id, cantidad, sumado_por, creado_en").order("creado_en", { ascending: false }),
  ]);
  return (
    <Masu
      perfiles={perfiles ?? []}
      filasIniciales={(filas ?? []).map((f) => ({ ...f, cantidad: Number(f.cantidad) })) as FilaMasu[]}
      uid={uid ?? null}
      esAdmin={!!esAdmin}
    />
  );
}

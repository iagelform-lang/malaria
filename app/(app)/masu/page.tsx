import { Suspense } from "react";
import { usuarioActual } from "@/lib/sesion";
import { IconoMasu } from "@/components/ui/IconoMasu";
import { Masu, type FilaMasu } from "@/components/masu/Masu";

export default function MasPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3 pr-12">
        <span className="grid size-12 place-items-center rounded-2xl bg-green-600/15 text-green-600">
          <IconoMasu className="size-8" />
        </span>
        <div>
          <h1 className="text-2xl font-bold">+U</h1>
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

/** Desde acá se pregunta al terminar cada juntada (las de antes no se piden) */
const DESDE_PREGUNTA = "2026-12-03T00:00:00-03:00";

async function Contenido() {
  const { supabase, uid, esAdmin } = await usuarioActual();
  const [{ data: perfiles }, { data: filas }, { data: fui }] = await Promise.all([
    supabase.from("perfiles").select("id, apodo, activo, oculto").order("apodo"),
    supabase
      .from("masu")
      .select("id, perfil_id, cantidad, sumado_por, creado_en, juntada_id")
      .order("creado_en", { ascending: false }),
    supabase
      .from("asistencias")
      .select("juntadas!inner(id, nombre, estado, finalizada_en)")
      .eq("perfil_id", uid ?? "")
      .eq("juntadas.estado", "finalizada")
      .gte("juntadas.finalizada_en", DESDE_PREGUNTA),
  ]);
  const lista = (filas ?? []).map((f) => ({ ...f, cantidad: Number(f.cantidad) })) as FilaMasu[];
  const respondidas = new Set(lista.filter((f) => f.juntada_id && f.perfil_id === uid).map((f) => f.juntada_id));
  const juntadasFui = new Map<string, string>();
  for (const a of (fui ?? []) as unknown as { juntadas: { id: string; nombre: string } }[]) juntadasFui.set(a.juntadas.id, a.juntadas.nombre);
  const pendientes = [...juntadasFui.entries()].filter(([id]) => !respondidas.has(id)).map(([id, nombre]) => ({ id, nombre }));

  // nombres de las juntadas que aparecen en el historial
  const ids = [...new Set(lista.map((f) => f.juntada_id).filter((x): x is string => !!x))];
  const { data: js } = ids.length ? await supabase.from("juntadas").select("id, nombre").in("id", ids) : { data: [] };

  return (
    <Masu
      perfiles={perfiles ?? []}
      filasIniciales={lista}
      pendientes={pendientes}
      nombresJuntadas={Object.fromEntries((js ?? []).map((j) => [j.id, j.nombre]))}
      uid={uid ?? null}
      esAdmin={!!esAdmin}
    />
  );
}

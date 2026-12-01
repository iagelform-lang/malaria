import { Suspense } from "react";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { usuarioActual } from "@/lib/sesion";
import { GaleriaFotos } from "@/components/fotos/GaleriaFotos";
import type { ItemGaleria } from "@/lib/galeria";

export default function FotosPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between pr-12">
        <h1 className="text-2xl font-bold">Fotos</h1>
        <Link
          href="/fotos/ranking"
          className="flex items-center gap-1.5 rounded-full bg-superficie px-4 py-2 text-sm font-semibold ring-1 ring-borde active:scale-95"
        >
          <Trophy className="size-4" /> Ranking
        </Link>
      </div>
      <Suspense
        fallback={
          <div className="grid grid-cols-3 gap-1.5">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="aspect-square animate-pulse rounded-lg bg-superficie" />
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
  const [{ data: items }, { data: perfiles }] = await Promise.all([
    supabase
      .from("galeria")
      .select("id, perfil_id, tipo, ruta, portada, duracion_s, creado_en")
      .order("creado_en", { ascending: false }),
    supabase.from("perfiles").select("id, apodo"),
  ]);
  return (
    <GaleriaFotos
      items={(items as ItemGaleria[] | null) ?? []}
      apodos={Object.fromEntries((perfiles ?? []).map((p) => [p.id, p.apodo]))}
      uid={uid ?? null}
      esAdmin={!!esAdmin}
    />
  );
}

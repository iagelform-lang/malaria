"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { mensajeError } from "@/lib/errores";

export type VotoFoto = { perfil_id: string; apodo: string; puntaje: number };

/** Formato "7,4" */
export function promedioTexto(votos: { puntaje: number }[]) {
  if (votos.length === 0) return "–";
  const p = votos.reduce((s, v) => s + v.puntaje, 0) / votos.length;
  return p.toLocaleString("es-AR", { maximumFractionDigits: 1 });
}

/** Puntuar la foto que está saliendo ahora (1 a 10). Los votos se ven con nombre. */
export function PuntajeFoto({ foto, votos, uid }: { foto: number; votos: VotoFoto[]; uid: string | null }) {
  const supabase = useMemo(() => crearClienteNavegador(), []);
  const router = useRouter();
  const [pendiente, empezar] = useTransition();
  const [elegido, setElegido] = useState<number | null>(null);
  const [error, setError] = useState("");
  const mio = elegido ?? votos.find((v) => v.perfil_id === uid)?.puntaje ?? null;
  const ordenados = [...votos].sort((a, b) => b.puntaje - a.puntaje || a.apodo.localeCompare(b.apodo));

  function puntuar(n: number) {
    setError("");
    setElegido(n);
    empezar(async () => {
      const { error } = await supabase.rpc("puntuar_foto", { p_foto: foto, p_puntaje: n });
      if (error) {
        setElegido(null);
        setError(mensajeError(error));
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-3 border-t border-borde p-4">
      <div className="flex items-baseline justify-between">
        <p className="font-semibold">{mio ? `Le pusiste ${mio}` : "¿Cuánto le ponés a esta foto?"}</p>
        {votos.length > 0 && (
          <p className="text-sm text-texto-suave">
            <span className="text-lg font-black text-acento">{promedioTexto(votos)}</span> · {votos.length}{" "}
            {votos.length === 1 ? "voto" : "votos"}
          </p>
        )}
      </div>
      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            onClick={() => puntuar(n)}
            disabled={pendiente}
            aria-pressed={mio === n}
            className={`h-11 rounded-xl text-lg font-bold active:scale-95 disabled:opacity-60 ${
              mio === n ? "bg-acento text-white" : "bg-fondo ring-1 ring-borde"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {ordenados.length > 0 && (
        <p className="text-sm text-texto-suave">
          {ordenados.map((v) => `${v.apodo} ${v.puntaje}`).join(" · ")}
        </p>
      )}
      <Link href="/fotos" className="flex items-center gap-1 self-start text-sm font-semibold text-acento">
        Ranking de fotos <ChevronRight className="size-4" />
      </Link>
    </div>
  );
}

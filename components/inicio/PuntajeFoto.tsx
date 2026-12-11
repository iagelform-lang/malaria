"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { mensajeError } from "@/lib/errores";
import { promedioTexto } from "@/lib/cuentaRegresiva";
import { ComentariosFoto } from "@/components/fotos/ComentariosFoto";

export type VotoFoto = { perfil_id: string; apodo: string; puntaje: number };

/**
 * Puntuar una foto o video (1 a 10). El voto no se cambia,
 * y los votos de los demás se ven recién después de votar.
 */
export function PuntajeFoto({
  clave,
  votos,
  uid,
  cantidad,
  alVotar,
  conRanking = true,
  puedeVotar = true,
}: {
  /** "f:<número>" (fija) o "g:<id>" (galería) */
  clave: string;
  /** votos visibles: vacío hasta que votás */
  votos: VotoFoto[];
  uid: string | null;
  /** cuántos votaron (se ve aunque no hayas votado) */
  cantidad: number;
  /** qué hacer después de votar (por defecto, recargar la pantalla) */
  alVotar?: () => void;
  conRanking?: boolean;
  /** un admin le puede sacar el voto de fotos a alguien */
  puedeVotar?: boolean;
}) {
  const supabase = useMemo(() => crearClienteNavegador(), []);
  const router = useRouter();
  const [pendiente, empezar] = useTransition();
  const [elegido, setElegido] = useState<number | null>(null);
  const [error, setError] = useState("");
  const mio = votos.find((v) => v.perfil_id === uid)?.puntaje ?? null;
  const ordenados = [...votos].sort((a, b) => b.puntaje - a.puntaje || a.apodo.localeCompare(b.apodo));

  function votar() {
    if (elegido === null) return;
    setError("");
    empezar(async () => {
      const { error } = await supabase.rpc("puntuar", { p_clave: clave, p_puntaje: elegido });
      if (error) setError(mensajeError(error));
      if (alVotar) alVotar();
      else router.refresh();
    });
  }

  const ranking = conRanking && (
    <Link href="/fotos/ranking" className="flex items-center gap-1 self-start text-sm font-semibold text-acento">
      Ranking de fotos <ChevronRight className="size-4" />
    </Link>
  );

  if (mio !== null)
    return (
      <div className="flex flex-col gap-2 border-t border-borde p-4">
        <div className="flex items-baseline justify-between">
          <p className="font-semibold">Le pusiste {mio}</p>
          <p className="text-sm text-texto-suave">
            <span className="text-lg font-black text-acento">{promedioTexto(votos)}</span> · {votos.length}{" "}
            {votos.length === 1 ? "voto" : "votos"}
          </p>
        </div>
        <p className="text-sm text-texto-suave">{ordenados.map((v) => `${v.apodo} ${v.puntaje}`).join(" · ")}</p>
        {ranking}
        <div className="mt-2 border-t border-borde pt-3">
          <ComentariosFoto clave={clave} uid={uid} />
        </div>
      </div>
    );

  if (!puedeVotar)
    return (
      <div className="flex flex-col gap-2 border-t border-borde p-4">
        <p className="text-sm text-texto-suave">No tenés habilitado votar fotos (lo decide un admin).</p>
        {ranking}
      </div>
    );

  return (
    <div className="flex flex-col gap-3 border-t border-borde p-4">
      <div>
        <p className="font-semibold">¿Cuánto le ponés?</p>
        <p className="text-sm text-texto-suave">
          {cantidad > 0
            ? `Ya ${cantidad === 1 ? "votó 1" : `votaron ${cantidad}`}. Votá para ver los puntajes.`
            : "Nadie votó todavía."}{" "}
          El voto no se puede cambiar. Después de votar podés ver y escribir comentarios.
        </p>
      </div>
      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            onClick={() => setElegido(n)}
            disabled={pendiente}
            aria-pressed={elegido === n}
            className={`h-11 rounded-xl text-lg font-bold active:scale-95 disabled:opacity-60 ${
              elegido === n ? "bg-acento text-white" : "bg-fondo ring-1 ring-borde"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      {elegido !== null && (
        <button
          onClick={votar}
          disabled={pendiente}
          className="h-12 rounded-2xl bg-acento text-lg font-bold text-white active:scale-95 disabled:opacity-60"
        >
          {pendiente ? "Votando…" : `Votar ${elegido}`}
        </button>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {ranking}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { promedioTexto } from "@/lib/cuentaRegresiva";

export type FilaRanking = {
  clave: string;
  /** miniatura (los videos, su portada) */
  img: string;
  /** archivo para verla en grande (foto, GIF o video) */
  grande: string;
  esVideo: boolean;
  votos: { apodo: string; puntaje: number }[];
  promedio: number;
};

/** Lista del ranking: al tocar una foto se abre en grande con el voto de cada uno */
export function ListaRanking({ filas, numerada = false }: { filas: FilaRanking[]; numerada?: boolean }) {
  const [abierta, setAbierta] = useState<{ fila: FilaRanking; puesto: number | null } | null>(null);

  return (
    <>
      <ol className="flex flex-col gap-2">
        {filas.map((f, i) => (
          <li key={f.clave}>
            <button
              onClick={() => setAbierta({ fila: f, puesto: numerada ? i + 1 : null })}
              className="flex w-full items-center gap-3 rounded-2xl bg-superficie p-2 pr-4 text-left ring-1 ring-borde active:scale-[0.99]"
            >
              {numerada && <span className="w-7 text-center text-lg font-black text-texto-suave">{i + 1}</span>}
              {/* eslint-disable-next-line @next/next/no-img-element -- foto estática ya optimizada */}
              <img src={f.img} alt={f.esVideo ? "Video" : "Foto"} loading="lazy" className="size-20 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <p className="text-2xl font-black text-acento">
                  {promedioTexto(f.votos)}
                  <span className="ml-1 text-sm font-normal text-texto-suave">
                    · {f.votos.length} {f.votos.length === 1 ? "voto" : "votos"}
                  </span>
                </p>
                <p className="truncate text-sm text-texto-suave">{f.votos.map((v) => `${v.apodo} ${v.puntaje}`).join(" · ")}</p>
              </div>
            </button>
          </li>
        ))}
      </ol>
      {abierta && <VerFoto fila={abierta.fila} puesto={abierta.puesto} alCerrar={() => setAbierta(null)} />}
    </>
  );
}

function VerFoto({ fila, puesto, alCerrar }: { fila: FilaRanking; puesto: number | null; alCerrar: () => void }) {
  useEffect(() => {
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const conEsc = (e: KeyboardEvent) => e.key === "Escape" && alCerrar();
    window.addEventListener("keydown", conEsc);
    return () => {
      document.body.style.overflow = previo;
      window.removeEventListener("keydown", conEsc);
    };
  }, [alCerrar]);

  return (
    <div role="dialog" aria-label="Foto del ranking" className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-black/95">
      <div className="flex items-center justify-between p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] text-white">
        <p className="font-semibold">{puesto ? `Puesto ${puesto}` : "Con pocos votos"}</p>
        <button onClick={alCerrar} aria-label="Cerrar" className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-2 text-sm font-semibold">
          <X className="size-4" /> Cerrar
        </button>
      </div>
      <div className="flex min-h-[45vh] flex-1 items-center justify-center px-2">
        {fila.esVideo ? (
          <video src={fila.grande} poster={fila.img} controls playsInline className="max-h-[65vh] max-w-full" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- foto estática ya optimizada
          <img src={fila.grande} alt="Foto" className="max-h-[65vh] max-w-full object-contain" />
        )}
      </div>
      <div className="m-3 rounded-2xl bg-superficie p-4">
        <div className="mb-2 flex items-baseline justify-between">
          <p className="font-semibold">Votos</p>
          <p className="text-sm text-texto-suave">
            <span className="text-2xl font-black text-acento">{promedioTexto(fila.votos)}</span> · {fila.votos.length}{" "}
            {fila.votos.length === 1 ? "voto" : "votos"}
          </p>
        </div>
        <ul className="flex flex-col divide-y divide-borde">
          {fila.votos.map((v) => (
            <li key={v.apodo} className="flex items-center justify-between py-2">
              <span>{v.apodo}</span>
              <span className="text-lg font-bold">{v.puntaje}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { promedioTexto } from "@/lib/cuentaRegresiva";
import { BotonCerrar, PantallaCompleta } from "@/components/ui/PantallaCompleta";
import { FotoConZoom } from "@/components/ui/FotoConZoom";
import { ComentariosFoto } from "@/components/fotos/ComentariosFoto";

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
export function ListaRanking({
  filas,
  numerada = false,
  uid = null,
}: {
  filas: FilaRanking[];
  numerada?: boolean;
  uid?: string | null;
}) {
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
      {abierta && <VerFoto fila={abierta.fila} puesto={abierta.puesto} uid={uid} alCerrar={() => setAbierta(null)} />}
    </>
  );
}

function VerFoto({
  fila,
  puesto,
  uid,
  alCerrar,
}: {
  fila: FilaRanking;
  puesto: number | null;
  uid: string | null;
  alCerrar: () => void;
}) {
  return (
    <PantallaCompleta alCerrar={alCerrar} etiqueta="Foto del ranking" className="flex flex-col overflow-y-auto">
      <BotonCerrar alCerrar={alCerrar} />
      <p className="p-3 pr-32 pt-[calc(env(safe-area-inset-top)+1.4rem)] font-semibold text-white">
        {puesto ? `Puesto ${puesto}` : "Con pocos votos"}
      </p>
      <div className="flex shrink-0 items-center justify-center px-2">
        {fila.esVideo ? (
          <video src={fila.grande} poster={fila.img} controls playsInline className="max-h-[65vh] max-w-full" />
        ) : (
          <FotoConZoom src={fila.grande} alt="Foto" className="h-[65vh] w-full" />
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
        <div className="mt-3 border-t border-borde pt-3">
          <ComentariosFoto clave={fila.clave} uid={uid} />
        </div>
      </div>
    </PantallaCompleta>
  );
}

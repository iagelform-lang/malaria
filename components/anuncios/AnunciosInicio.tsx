"use client";

import { useEffect, useState } from "react";
import { Megaphone, X } from "lucide-react";

export type Anuncio = { id: number; titulo: string; texto: string; autor: string; creado_en: string };

const CLAVE = "malaria-anuncios-ocultos";

function leerOcultos(): number[] {
  try {
    return JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
  } catch {
    return [];
  }
}

/** Anuncios de los admins arriba de todo en Inicio (cada uno los puede ocultar) */
export function AnunciosInicio({ anuncios }: { anuncios: Anuncio[] }) {
  const [ocultos, setOcultos] = useState<number[]>([]);
  useEffect(() => {
    const t = setTimeout(() => setOcultos(leerOcultos()), 0);
    return () => clearTimeout(t);
  }, []);
  const visibles = anuncios.filter((a) => !ocultos.includes(a.id));
  if (visibles.length === 0) return null;

  function ocultar(id: number) {
    const nuevos = [...ocultos, id];
    setOcultos(nuevos);
    try {
      localStorage.setItem(CLAVE, JSON.stringify(nuevos.slice(-50)));
    } catch {
      // sin almacenamiento: queda oculto solo por ahora
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {visibles.map((a) => (
        <div key={a.id} className="flex gap-3 rounded-2xl border-2 border-amber-500 bg-amber-500/10 p-4">
          <Megaphone className="mt-0.5 size-5 shrink-0 text-amber-600" />
          <div className="min-w-0 flex-1">
            <p className="font-bold">{a.titulo}</p>
            {a.texto && <p className="whitespace-pre-line break-words text-sm">{a.texto}</p>}
            <p className="mt-1 text-xs text-texto-suave">
              Anuncio de {a.autor} ·{" "}
              {new Date(a.creado_en).toLocaleDateString("es-AR", { day: "numeric", month: "short", timeZone: "America/Argentina/Buenos_Aires" })}
            </p>
          </div>
          <button onClick={() => ocultar(a.id)} aria-label="Ocultar anuncio" className="shrink-0 self-start text-texto-suave">
            <X className="size-5" />
          </button>
        </div>
      ))}
    </div>
  );
}

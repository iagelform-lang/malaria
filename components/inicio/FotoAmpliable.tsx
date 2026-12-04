"use client";

import { useState } from "react";
import { BotonCerrar, PantallaCompleta } from "@/components/ui/PantallaCompleta";
import { FotoConZoom } from "@/components/ui/FotoConZoom";

/** La foto entera dentro de la tarjeta; al tocarla se abre en pantalla completa */
export function FotoAmpliable({ src, alt }: { src: string; alt: string }) {
  const [abierta, setAbierta] = useState(false);

  return (
    <>
      <button
        onClick={() => setAbierta(true)}
        aria-label="Ver la foto en grande"
        className="relative block aspect-[4/5] max-h-[65vh] w-full overflow-hidden bg-black"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- fondo decorativo */}
        <img src={src} alt="" aria-hidden className="absolute inset-0 size-full scale-110 object-cover opacity-60 blur-2xl" />
        {/* eslint-disable-next-line @next/next/no-img-element -- foto estática ya optimizada */}
        <img src={src} alt={alt} className="relative size-full object-contain" />
      </button>

      {abierta && (
        <PantallaCompleta
          alCerrar={() => setAbierta(false)}
          etiqueta={alt}
          onClick={() => setAbierta(false)}
          className="flex items-center justify-center p-2"
        >
          <BotonCerrar alCerrar={() => setAbierta(false)} />
          <FotoConZoom src={src} alt={alt} className="size-full" />
          <p className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+1rem)] text-center text-xs text-white/60">
            Pellizcá o tocá dos veces para hacer zoom
          </p>
        </PantallaCompleta>
      )}
    </>
  );
}

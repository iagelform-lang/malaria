"use client";

import { useRef, useState } from "react";
import { FotoAmpliable } from "@/components/inicio/FotoAmpliable";

/** Una foto, o varias que se pasan deslizando con el dedo (con puntitos abajo) */
export function FotosDeslizables({ srcs, alt }: { srcs: string[]; alt: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const [actual, setActual] = useState(0);
  if (srcs.length === 0) return null;
  if (srcs.length === 1) return <FotoAmpliable src={srcs[0]} alt={alt} />;

  return (
    <div className="relative">
      <div
        ref={caja}
        onScroll={(e) => {
          const el = e.currentTarget;
          setActual(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {srcs.map((src, i) => (
          <div key={src} className="w-full shrink-0 snap-center">
            <FotoAmpliable src={src} alt={`${alt} (${i + 1} de ${srcs.length})`} />
          </div>
        ))}
      </div>
      <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white">
        {actual + 1}/{srcs.length}
      </span>
      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
        {srcs.map((src, i) => (
          <span key={src} className={`size-2 rounded-full ${i === actual ? "bg-white" : "bg-white/40"}`} />
        ))}
      </div>
    </div>
  );
}

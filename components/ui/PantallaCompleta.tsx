"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

/**
 * Capa a pantalla completa (fotos en grande, visores). Se dibuja directo en <body> para que nada de la página
 * la corte, traba el scroll de atrás y se cierra con "Cerrar", con Escape o con el gesto/botón de atrás del celular
 * (sin salir de la página: antes, el "atrás" llevaba a Inicio).
 */
export function PantallaCompleta({
  alCerrar,
  etiqueta,
  className = "",
  onClick,
  children,
}: {
  alCerrar: () => void;
  etiqueta: string;
  className?: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  const cerrar = useRef(alCerrar);
  useEffect(() => {
    cerrar.current = alCerrar;
  }, [alCerrar]);

  useEffect(() => {
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // una entrada en el historial: el "atrás" del celular cierra esto en vez de irse de la página.
    // Se pone un instante después de abrir (si se desarma enseguida, no queda nada colgado en el historial).
    const id = Math.random().toString(36).slice(2);
    let puesta = false;
    const poner = window.setTimeout(() => {
      window.history.pushState({ ...window.history.state, capaMalaria: id }, "");
      puesta = true;
    }, 0);
    const conAtras = () => {
      if (window.history.state?.capaMalaria !== id) cerrar.current();
    };
    const conEsc = (e: KeyboardEvent) => e.key === "Escape" && cerrar.current();
    window.addEventListener("popstate", conAtras);
    window.addEventListener("keydown", conEsc);
    return () => {
      window.clearTimeout(poner);
      document.body.style.overflow = previo;
      window.removeEventListener("popstate", conAtras);
      window.removeEventListener("keydown", conEsc);
      // si se cerró con el botón, se saca la entrada que habíamos puesto
      if (puesta && window.history.state?.capaMalaria === id) window.history.back();
    };
  }, []);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={etiqueta} onClick={onClick} className={`fixed inset-0 z-[60] bg-black ${className}`}>
      {children}
    </div>,
    document.body,
  );
}

/**
 * Botón "Cerrar" de las capas a pantalla completa: fijo arriba a la derecha (respeta la muesca del celular),
 * oscuro y con borde claro, así se lee bien encima de cualquier foto.
 */
export function BotonCerrar({ alCerrar }: { alCerrar: () => void }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        alCerrar();
      }}
      aria-label="Cerrar"
      className="fixed right-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-10 flex items-center gap-1.5 rounded-full bg-black/80 px-4 py-2.5 text-base font-semibold text-white shadow-lg ring-1 ring-white/50 backdrop-blur active:scale-95"
    >
      <X className="size-5" /> Cerrar
    </button>
  );
}

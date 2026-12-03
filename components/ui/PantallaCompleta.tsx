"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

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

    // una entrada en el historial: el "atrás" del celular cierra esto en vez de irse de la página
    window.history.pushState({ ...window.history.state, capaMalaria: true }, "");
    let porAtras = false;
    const conAtras = () => {
      porAtras = true;
      cerrar.current();
    };
    const conEsc = (e: KeyboardEvent) => e.key === "Escape" && cerrar.current();
    window.addEventListener("popstate", conAtras);
    window.addEventListener("keydown", conEsc);
    return () => {
      document.body.style.overflow = previo;
      window.removeEventListener("popstate", conAtras);
      window.removeEventListener("keydown", conEsc);
      // si se cerró con el botón, se saca la entrada que habíamos puesto
      if (!porAtras && window.history.state?.capaMalaria) window.history.back();
    };
  }, []);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={etiqueta} onClick={onClick} className={`fixed inset-0 z-[60] ${className}`}>
      {children}
    </div>,
    document.body,
  );
}

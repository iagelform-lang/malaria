"use client";

import { useRef, useState } from "react";

type Vista = { escala: number; x: number; y: number };
const MAX = 5;

/**
 * Foto que se puede agrandar: pellizcar con dos dedos, doble toque (o doble clic) para acercar/alejar,
 * arrastrar para moverse cuando está agrandada y la ruedita del mouse en la compu.
 * (La app tiene el zoom del navegador apagado, por eso se hace acá.)
 */
export function FotoConZoom({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const [vista, setVista] = useState<Vista>({ escala: 1, x: 0, y: 0 });
  const dedos = useRef(new Map<number, { x: number; y: number }>());
  const inicio = useRef<{ dist: number; escala: number; cx: number; cy: number; x: number; y: number } | null>(null);
  const ultimoToque = useRef(0);
  const [tocando, setTocando] = useState(false);

  const limitar = (v: Vista): Vista => {
    const escala = Math.min(MAX, Math.max(1, v.escala));
    if (escala === 1) return { escala: 1, x: 0, y: 0 };
    return { escala, x: v.x, y: v.y };
  };

  function alternar(cx: number, cy: number, caja: DOMRect) {
    setVista((v) => {
      if (v.escala > 1) return { escala: 1, x: 0, y: 0 };
      // acerca 2,5x hacia donde se tocó
      const px = cx - (caja.left + caja.width / 2);
      const py = cy - (caja.top + caja.height / 2);
      return { escala: 2.5, x: -px * 1.5, y: -py * 1.5 };
    });
  }

  return (
    <div
      className={`flex touch-none select-none items-center justify-center overflow-hidden ${className}`}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        setTocando(true);
        dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const ps = [...dedos.current.values()];
        if (ps.length === 2) {
          inicio.current = {
            dist: Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y),
            escala: vista.escala,
            cx: (ps[0].x + ps[1].x) / 2,
            cy: (ps[0].y + ps[1].y) / 2,
            x: vista.x,
            y: vista.y,
          };
        } else if (ps.length === 1) {
          const ahora = Date.now();
          if (ahora - ultimoToque.current < 300) {
            alternar(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
            ultimoToque.current = 0;
          } else ultimoToque.current = ahora;
          inicio.current = { dist: 0, escala: vista.escala, cx: e.clientX, cy: e.clientY, x: vista.x, y: vista.y };
        }
      }}
      onPointerMove={(e) => {
        if (!dedos.current.has(e.pointerId) || !inicio.current) return;
        dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const ps = [...dedos.current.values()];
        const i = inicio.current;
        if (ps.length >= 2 && i.dist > 0) {
          const dist = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
          const cx = (ps[0].x + ps[1].x) / 2;
          const cy = (ps[0].y + ps[1].y) / 2;
          setVista(limitar({ escala: (i.escala * dist) / i.dist, x: i.x + (cx - i.cx), y: i.y + (cy - i.cy) }));
        } else if (ps.length === 1 && vista.escala > 1) {
          setVista(limitar({ escala: vista.escala, x: i.x + (e.clientX - i.cx), y: i.y + (e.clientY - i.cy) }));
        }
      }}
      onPointerUp={(e) => {
        dedos.current.delete(e.pointerId);
        const ps = [...dedos.current.values()];
        if (ps.length === 0) setTocando(false);
        // si queda un dedo, sigue arrastrando desde ahí
        inicio.current = ps.length === 1 ? { dist: 0, escala: vista.escala, cx: ps[0].x, cy: ps[0].y, x: vista.x, y: vista.y } : null;
      }}
      onPointerCancel={(e) => {
        dedos.current.delete(e.pointerId);
        inicio.current = null;
        setTocando(false);
      }}
      onWheel={(e) => setVista((v) => limitar({ ...v, escala: v.escala * (e.deltaY < 0 ? 1.15 : 1 / 1.15) }))}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- foto estática ya optimizada */}
      <img
        src={src}
        alt={alt}
        draggable={false}
        style={{
          transform: `translate(${vista.x}px, ${vista.y}px) scale(${vista.escala})`,
          transition: tocando ? "none" : "transform 0.15s ease-out",
        }}
        className="mx-auto max-h-full max-w-full object-contain will-change-transform"
      />
    </div>
  );
}

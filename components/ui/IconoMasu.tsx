/** Hoja de marihuana (dibujo propio, 7 hojitas) con la misma forma de uso que los íconos de lucide */
export function IconoMasu({ className = "size-6" }: { className?: string }) {
  // una hojita apuntando hacia arriba, con la base en (12, 15)
  const hojita = "M12 15 C10.6 11.5 10.7 6.5 12 1.5 C13.3 6.5 13.4 11.5 12 15 Z";
  const hojitas: [number, number][] = [
    [0, 1],
    [-32, 0.9],
    [32, 0.9],
    [-64, 0.72],
    [64, 0.72],
    [-100, 0.5],
    [100, 0.5],
  ];
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      {hojitas.map(([giro, escala]) => (
        <path
          key={giro}
          d={hojita}
          transform={`translate(12 15) rotate(${giro}) scale(${escala}) translate(-12 -15)`}
        />
      ))}
      <path d="M12 15 L12 22.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

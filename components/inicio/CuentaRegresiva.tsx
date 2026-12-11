import { MediaTurnoVista } from "@/components/inicio/MediaTurnoVista";
import { PuntajeFoto, type VotoFoto } from "@/components/inicio/PuntajeFoto";
import type { MediaTurno } from "@/lib/galeria";
import { ANIO_EVENTO, anioDelEvento, diaDeRotacion, diasQueFaltan, esDeNoche, FOTOS, NOMBRE_EVENTO, PRIMER_DIA, type FechaParaCuenta } from "@/lib/cuentaRegresiva";

/**
 * Tarjeta grande en Inicio: "Faltan X días para El Malariaso" con fotos que cambian cada 2 horas (de noche, cartel).
 * Fuera de la cuenta (después del evento) sigue como "Recuerdos del grupo" con la misma rotación.
 */
export function CuentaRegresiva({
  fechas,
  hoyBA,
  horaBA,
  media = null,
  votos = [],
  uid = null,
  cantidadVotos = 0,
  puedeVotar = true,
}: {
  /** lo que sale en este turno (foto fija o algo de la galería) */
  media?: MediaTurno | null;
  fechas: FechaParaCuenta[];
  hoyBA: string;
  horaBA: number;
  /** puntajes de la foto actual */
  votos?: VotoFoto[];
  uid?: string | null;
  cantidadVotos?: number;
  puedeVotar?: boolean;
}) {
  if (FOTOS.length === 0) return null;
  if (diaDeRotacion(hoyBA) < 0) return null;
  const evento = fechas.find((f) => NOMBRE_EVENTO.test(f.nombre));
  const faltan = evento ? diasQueFaltan(evento, hoyBA) : null;
  const dur = Math.max(1, evento?.duracion_dias ?? 1);
  // en cuenta: desde 32 días antes hasta el último día del evento
  const enCuenta =
    evento && faltan !== null && faltan <= PRIMER_DIA && faltan >= -(dur - 1) && anioDelEvento(faltan, hoyBA) === ANIO_EVENTO;
  const puntaje = media ? <PuntajeFoto key={media.clave} clave={media.clave} votos={votos} uid={uid} cantidad={cantidadVotos} puedeVotar={puedeVotar} /> : null;
  const autor = media?.autor ? (
    <p className="text-sm text-texto-suave">
      {media.tipo === "video" ? "🎬 Video" : "📸 Foto"} de {media.autor}
    </p>
  ) : null;

  if (!enCuenta) {
    if (esDeNoche(horaBA))
      return (
        <div className="flex flex-col items-center gap-2 rounded-3xl bg-zinc-900 px-5 py-8 text-center text-white shadow-sm">
          <span className="text-5xl">🌙</span>
          <p className="text-2xl font-black">Flaco, andá a dormir</p>
          <p className="text-sm text-zinc-400">La próxima foto sale a las 9</p>
        </div>
      );
    return (
      <div className="overflow-hidden rounded-3xl bg-superficie shadow-sm ring-1 ring-borde">
        {media && <MediaTurnoVista media={media} alt="Recuerdos del grupo" />}
        <div className="p-4">
          <p className="text-xl font-bold leading-tight">📸 Recuerdos del grupo 🦟</p>
          {autor}
        </div>
        {puntaje}
      </div>
    );
  }

  if (esDeNoche(horaBA))
    return (
      <div className="flex flex-col items-center gap-2 rounded-3xl bg-zinc-900 px-5 py-8 text-center text-white shadow-sm">
        <span className="text-5xl">🌙</span>
        <p className="text-2xl font-black">Flaco, andá a dormir</p>
        <p className="text-sm text-zinc-400">
          {faltan > 0
            ? `${faltan === 1 ? "Falta" : "Faltan"} ${faltan} ${faltan === 1 ? "día" : "días"} para ${evento.nombre} 🦟`
            : `¡Arrancó ${evento.nombre}! 🦟`}{" "}
          · La próxima foto sale a las 9
        </p>
      </div>
    );

  return (
    <div className="overflow-hidden rounded-3xl bg-superficie shadow-sm ring-1 ring-borde">
      {media && <MediaTurnoVista media={media} alt={`Cuenta regresiva: faltan ${faltan} días`} />}
      <div className="flex items-center gap-4 p-4">
        {faltan > 0 ? (
          <>
            <div className="flex flex-col items-center leading-none">
              <span className="text-5xl font-black text-acento">{faltan}</span>
              <span className="text-sm text-texto-suave">{faltan === 1 ? "día" : "días"}</span>
            </div>
            <p className="text-xl font-bold leading-tight">
              {faltan === 1 ? "Falta" : "Faltan"} {faltan} {faltan === 1 ? "día" : "días"} para {evento.nombre} 🦟
            </p>
          </>
        ) : (
          <p className="text-2xl font-black leading-tight">¡Arrancó {evento.nombre}! 🦟</p>
        )}
      </div>
      {autor && <div className="-mt-2 px-4 pb-3">{autor}</div>}
      {puntaje}
    </div>
  );
}

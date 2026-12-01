// Cuenta regresiva con una foto por día para un evento del grupo (El Malariaso).
// Las fotos están en public/<CARPETA>/NN.jpg, donde NN = cuántos días faltan (00 = el día del evento).
// La carpeta tiene un nombre imposible de adivinar: solo la ve quien tiene la app.

export const CARPETA = "cr-db6d31288d68";

/** Números de foto cargados (días que faltan). Se completa al subir las fotos. */
export const FOTOS: number[] = Array.from({ length: 316 }, (_, i) => i); // 00 a 32 (una por día) + 33 a 315 (las del grupo)

/** Fotos que son GIF animado: en la app se muestra el .gif; en el aviso, el .jpg (un cuadro quieto) */
export const GIFS: number[] = [104];

/** Ruta del archivo de una foto */
export function rutaFoto(n: number) {
  return `/${CARPETA}/${String(n).padStart(2, "0")}.${GIFS.includes(n) ? "gif" : "jpg"}`;
}

/** Año del Malariaso al que apunta la cuenta. El próximo todavía no tiene fecha: hasta que se cambie, después de este solo hay "Recuerdos del grupo". */
export const ANIO_EVENTO = 2026;

/** El evento al que apunta la cuenta (se busca por nombre en las fechas del grupo) */
export const NOMBRE_EVENTO = /malariaso/i;

export type FechaParaCuenta = {
  nombre: string;
  dia: number;
  mes: number;
  duracion_dias?: number | null;
};

/** Días que faltan para la próxima vez que empieza el evento (0 = hoy), según el día de Buenos Aires */
export function diasQueFaltan(f: FechaParaCuenta, hoyBA: string) {
  const [y, m, d] = hoyBA.split("-").map(Number);
  const hoy = Date.UTC(y, m - 1, d);
  let inicio = Date.UTC(y, f.mes - 1, f.dia);
  const dur = Math.max(1, f.duracion_dias ?? 1);
  // si ya terminó este año, va el del año que viene
  if (inicio + (dur - 1) * 86_400_000 < hoy)
    inicio = Date.UTC(y + 1, f.mes - 1, f.dia);
  return Math.round((inicio - hoy) / 86_400_000);
}

/** Año de la próxima vez que empieza (o del que está en curso) */
export function anioDelEvento(faltan: number, hoyBA: string) {
  const [y, m, d] = hoyBA.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) + faltan * 86_400_000).getUTCFullYear();
}

/** La foto para hoy: la del número exacto, o si falta, la más cercana ya pasada (número más alto) */
export function fotoDelDia(faltan: number) {
  const n = Math.max(0, faltan);
  if (FOTOS.includes(n)) return rutaFoto(n);
  const anteriores = FOTOS.filter((x) => x > n).sort((a, b) => a - b);
  return anteriores.length
    ? rutaFoto(anteriores[0])
    : null;
}

// ---- Foto cada 2 horas, de 9 a 0; de noche, cartel ----
/** Días que faltaban cuando arrancó la cuenta */
export const PRIMER_DIA = 32;
export const PRIMERA_HORA = 9;
export const CADA_HORAS = 2;
export const TURNOS_POR_DIA = Math.ceil((24 - PRIMERA_HORA) / CADA_HORAS); // 8: 9, 11, 13, 15, 17, 19, 21, 23

/** Números que son copia de otra foto (rellenaban días): no entran en la rotación */
const REPETIDAS = [0, 30, 25, 23, 13];
/** Fotos distintas (sin las repetidas), mezcladas: es el orden en que salen. La 11 se sacó: es la misma que la 56. */
export const FOTOS_UNICAS: number[] = [
   39, 82, 57, 24, 53, 32, 102, 91, 86, 78, 52, 33, 21, 49, 54, 10, 88, 77, 93,
   51, 94, 3, 63, 56, 26, 90, 17, 67, 59, 42, 15, 92, 69, 58, 74, 48, 44, 68, 7,
   41, 75, 79, 71, 37, 66, 98, 18, 50, 60, 40, 31, 19, 95, 34, 84, 47, 1, 36, 87,
   45, 16, 38, 29, 61, 46, 101, 4, 35, 97, 5, 8, 9, 72, 2, 22, 89, 55, 81, 6, 73,
   12, 20, 43, 100, 104, 152, 177, 226, 130, 259, 237, 76, 143, 263, 307, 160,
   272, 232, 249, 212, 85, 224, 128, 27, 174, 149, 165, 305, 208, 273, 194, 250,
   62, 300, 202, 186, 120, 171, 124, 166, 275, 168, 115, 181, 196, 173, 215, 302,
   227, 309, 211, 251, 189, 80, 206, 222, 256, 106, 118, 163, 279, 161, 295, 151,
   147, 243, 311, 178, 268, 231, 301, 105, 264, 204, 134, 188, 207, 110, 193,
   313, 230, 253, 203, 150, 271, 108, 238, 123, 239, 83, 258, 278, 283, 298, 220,
   154, 281, 158, 299, 155, 197, 144, 262, 187, 210, 136, 156, 14, 153, 294, 218,
   169, 270, 286, 119, 214, 109, 285, 308, 205, 234, 180, 113, 159, 216, 261,
   241, 127, 179, 199, 280, 265, 175, 312, 284, 245, 242, 117, 184, 129, 293,
   314, 303, 133, 70, 236, 246, 176, 255, 157, 190, 260, 240, 254, 290, 96, 228,
   252, 164, 162, 125, 209, 116, 146, 274, 103, 292, 121, 64, 195, 183, 221, 219,
   135, 247, 111, 288, 244, 310, 28, 217, 315, 304, 145, 112, 266, 114, 225, 296,
   223, 140, 297, 200, 269, 248, 131, 99, 276, 137, 289, 107, 126, 198, 141, 142,
   122, 233, 257, 282, 139, 132, 148, 138, 291, 191, 287, 267, 172, 65, 182, 201,
   306, 192, 170, 167, 213, 235, 277, 185, 229,
].filter((n) => FOTOS.includes(n) && !REPETIDAS.includes(n));

/** true de 0 a 9 de la mañana (hora de Buenos Aires): en lugar de foto, "andá a dormir" */
export function esDeNoche(horaBA: number) {
  return horaBA < PRIMERA_HORA;
}

/** Día en que arrancó la rotación (32 días antes del Malariaso 2026). Desde acá se cuentan los turnos, para siempre. */
export const INICIO_ROTACION = "2026-11-20";

/** Días desde que arrancó la rotación (0 = el primer día) */
export function diaDeRotacion(hoyBA: string) {
  const [y, m, d] = hoyBA.split("-").map(Number);
  const [y0, m0, d0] = INICIO_ROTACION.split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y0, m0 - 1, d0)) / 86_400_000);
}

/**
 * El 30/11/2026 hubo 3 turnos con 2 fotos (19, 21 y 23 hs): del turno TURNO_DOBLE al FIN_DOBLE (sin incluirlo).
 * Antes y después, 1 foto por turno; las posiciones siguen corridas para no repetir las que ya salieron.
 */
export const TURNO_DOBLE = 85;
export const FIN_DOBLE = 88;

function esTurnoDoble(turnoGlobal: number) {
  return turnoGlobal >= TURNO_DOBLE && turnoGlobal < FIN_DOBLE;
}

/** Posición en FOTOS_UNICAS de la primera foto de un turno */
export function posicionDelTurno(turnoGlobal: number) {
  if (turnoGlobal < TURNO_DOBLE) return turnoGlobal;
  if (turnoGlobal < FIN_DOBLE) return 2 * turnoGlobal - TURNO_DOBLE;
  return turnoGlobal + (FIN_DOBLE - TURNO_DOBLE);
}

/**
 * Las fotos de este momento (1, salvo los 3 turnos dobles del 30/11): cambian cada 2 horas y recorren todas las fotos distintas
 * en orden antes de repetir. Siguen después del Malariaso (como "Recuerdos del grupo").
 */
export function fotosDelMomento(hoyBA: string, horaBA: number): string[] {
  if (esDeNoche(horaBA) || FOTOS_UNICAS.length === 0) return [];
  const dia = diaDeRotacion(hoyBA);
  if (dia < 0) return [];
  const turnoGlobal = dia * TURNOS_POR_DIA + Math.floor((horaBA - PRIMERA_HORA) / CADA_HORAS);
  const p = posicionDelTurno(turnoGlobal);
  const cuantas = esTurnoDoble(turnoGlobal) ? 2 : 1;
  return Array.from({ length: cuantas }, (_, k) => rutaFoto(FOTOS_UNICAS[(p + k) % FOTOS_UNICAS.length]));
}

/** Número de la foto que está saliendo ahora (la primera, si hay 2), o null de noche: es la que se puede puntuar */
export function fotoNumeroDelMomento(hoyBA: string, horaBA: number): number | null {
  const ruta = fotosDelMomento(hoyBA, horaBA)[0];
  const m = ruta?.match(/\/(\d+)\.(jpg|gif)$/);
  return m ? Number(m[1]) : null;
}

/** Ruta de una foto para mostrar quieta (los GIF, en su cuadro .jpg) */
export function rutaFotoQuieta(n: number) {
  return `/${CARPETA}/${String(n).padStart(2, "0")}.jpg`;
}

/** Promedio de puntajes en formato "7,4" (sirve en el servidor y en el navegador) */
export function promedioTexto(votos: { puntaje: number }[]) {
  if (votos.length === 0) return "–";
  const p = votos.reduce((s, v) => s + v.puntaje, 0) / votos.length;
  return p.toLocaleString("es-AR", { maximumFractionDigits: 1 });
}

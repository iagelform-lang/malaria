// Traduce los códigos que lanzan las funciones SQL a mensajes para mostrar
const MENSAJES: Record<string, string> = {
  NO_AUTORIZADO: "Solo el anfitrión o un admin puede hacer eso.",
  JUNTADA_NO_ACTIVA: "La juntada no está en curso.",
  QR_INVALIDO: "Ese QR no es válido (¿lo regeneró?).",
  YA_HAY_UNA_ACTIVA: "Ya hay otra juntada en curso. Finalizala primero.",
  NO_ESTA_PROPUESTA: "La juntada ya no está propuesta.",
  NO_ESTA_ACTIVA: "La juntada no está en curso.",
  YA_TIENE_SALIDA: "Ya tenía la salida marcada.",
  SIGUE_EN_LA_JUNTADA: "Todavía está en la juntada: usá el botón Se fue.",
  HORA_FUERA_DE_RANGO: "La hora tiene que estar entre que llegó y la salida que tiene ahora.",
  HORA_INVALIDA: "Esa hora no tiene sentido (antes de entrar o en el futuro).",
  ASISTENCIA_INEXISTENTE: "No encontramos ese registro.",
  ULTIMO_ADMIN: "Tiene que quedar al menos un admin.",
  NO_A_SI_MISMO: "No te podés desactivar a vos mismo.",
  TODAVIA_NO: "Todavía no es la hora: arranca sola a la hora programada.",
  JUNTADA_INEXISTENTE: "Esa juntada ya no existe.",
  JUNTADA_CERRADA: "Esa juntada ya no se puede cambiar así.",
  SONDEO_CERRADO: "Esa votación ya se cerró.",
  SONDEO_INEXISTENTE: "Esa votación ya no existe.",
  FECHA_PASADA: "Esa fecha ya pasó: elegí otra.",
  PERFIL_INEXISTENTE: "No encontramos a esa persona.",
  NO_ES_LA_ACTUAL: "Esa foto ya cambió: puntuá la que está ahora.",
  PUNTAJE: "El puntaje va del 1 al 10.",
  FOTO_INEXISTENTE: "Esa foto ya no está (la borraron).",
  NO_PUEDE_VOTAR: "No tenés habilitado votar fotos (lo decide un admin).",
  YA_VOTASTE: "Ya votaste esta foto: el voto no se cambia.",
};

export function mensajeError(error: { message?: string } | null | undefined) {
  if (!error?.message) return "Algo salió mal. Probá de nuevo.";
  const codigo = Object.keys(MENSAJES).find((c) => error.message!.includes(c));
  return codigo ? MENSAJES[codigo] : "Algo salió mal. Probá de nuevo.";
}

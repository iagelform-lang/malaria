// Galería: fotos y videos que sube cada uno (bucket público "galeria"; las rutas llevan un id imposible de adivinar)

export const BUCKET_GALERIA = "galeria";
export const MAX_MB_VIDEO = 50;
export const MAX_SEG_VIDEO = 60;

export type ItemGaleria = {
  id: string;
  perfil_id: string;
  tipo: "foto" | "video";
  ruta: string;
  portada: string | null;
  duracion_s: number | null;
  creado_en: string;
};

/** Lo que sale en el turno de Inicio: una foto fija o algo de la galería */
export type MediaTurno = {
  clave: string;
  tipo: "foto" | "video";
  src: string;
  portada?: string;
  autor?: string;
};

export function urlGaleria(ruta: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${BUCKET_GALERIA}/${ruta}`;
}

/** Imagen chica para listas (los videos, su portada) */
export function miniaturaGaleria(item: Pick<ItemGaleria, "ruta" | "portada">) {
  return urlGaleria(item.portada ?? item.ruta);
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Loader2, Play, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { crearClienteNavegador } from "@/lib/supabase/client";
import {
  BUCKET_GALERIA,
  MAX_MB_VIDEO,
  MAX_SEG_VIDEO,
  miniaturaGaleria,
  urlGaleria,
  type ItemGaleria,
} from "@/lib/galeria";

/** Achica la foto en el celular antes de subirla (máx. 1600 px, JPEG) */
async function achicarFoto(archivo: File): Promise<Blob> {
  const img = await createImageBitmap(archivo);
  const escala = Math.min(1, 1600 / Math.max(img.width, img.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(img.width * escala);
  lienzo.height = Math.round(img.height * escala);
  lienzo.getContext("2d")!.drawImage(img, 0, 0, lienzo.width, lienzo.height);
  return new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal(new Error("foto"))), "image/jpeg", 0.82));
}

/** Lee la duración del video y saca un cuadro como portada (JPEG) */
async function prepararVideo(archivo: File): Promise<{ portada: Blob; duracion: number }> {
  const url = URL.createObjectURL(archivo);
  try {
    const v = document.createElement("video");
    v.preload = "auto";
    v.muted = true;
    v.playsInline = true;
    v.src = url;
    await new Promise<void>((ok, mal) => {
      v.onloadeddata = () => ok();
      v.onerror = () => mal(new Error("video"));
    });
    const duracion = v.duration;
    v.currentTime = Math.min(0.5, duracion / 2);
    await new Promise<void>((ok) => (v.onseeked = () => ok()));
    const escala = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.round(v.videoWidth * escala);
    lienzo.height = Math.round(v.videoHeight * escala);
    lienzo.getContext("2d")!.drawImage(v, 0, 0, lienzo.width, lienzo.height);
    const portada = await new Promise<Blob>((ok, mal) =>
      lienzo.toBlob((b) => (b ? ok(b) : mal(new Error("portada"))), "image/jpeg", 0.8),
    );
    return { portada, duracion };
  } finally {
    URL.revokeObjectURL(url);
  }
}

const EXT_VIDEO: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };

function fechaCorta(iso: string) {
  return new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "short", timeZone: "America/Argentina/Buenos_Aires" });
}

/**
 * Subir fotos y videos para las fotos diarias de Inicio. Es una galería oculta: lo subido se mezcla al azar
 * en la rotación, nadie lo ve antes de que salga y se vota en su turno. Acá cada uno ve lo suyo (los admins, todo).
 */
export function GaleriaFotos({
  items,
  apodos,
  salieron,
  uid,
  esAdmin,
}: {
  items: ItemGaleria[];
  apodos: Record<string, string>;
  /** ids de lo que ya salió en Inicio */
  salieron: string[];
  uid: string | null;
  esAdmin: boolean;
}) {
  const supabase = useMemo(() => crearClienteNavegador(), []);
  const router = useRouter();
  const entrada = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState(0);
  const [errores, setErrores] = useState<string[]>([]);
  const [abierto, setAbierto] = useState<ItemGaleria | null>(null);

  // si otro sube o borra algo, se actualiza sola
  useEffect(() => {
    const canal = supabase
      .channel("galeria")
      .on("postgres_changes", { event: "*", schema: "public", table: "galeria" }, () => router.refresh())
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, [supabase, router]);

  async function subirUno(archivo: File) {
    if (!uid) throw new Error("Tenés que entrar con tu cuenta.");
    const id = crypto.randomUUID();
    if (archivo.type.startsWith("image/")) {
      const blob = await achicarFoto(archivo);
      const ruta = `${uid}/${id}.jpg`;
      const { error: e1 } = await supabase.storage.from(BUCKET_GALERIA).upload(ruta, blob, { contentType: "image/jpeg" });
      if (e1) throw new Error("no se pudo subir");
      const { error: e2 } = await supabase.from("galeria").insert({ tipo: "foto", ruta });
      if (e2) {
        await supabase.storage.from(BUCKET_GALERIA).remove([ruta]);
        throw new Error("no se pudo guardar");
      }
      return;
    }
    const ext = EXT_VIDEO[archivo.type];
    if (!ext) throw new Error("ese formato de video no se puede subir (usá MP4 o MOV)");
    if (archivo.size > MAX_MB_VIDEO * 1024 * 1024) throw new Error(`pesa más de ${MAX_MB_VIDEO} MB`);
    const { portada, duracion } = await prepararVideo(archivo);
    if (duracion > MAX_SEG_VIDEO + 0.5) throw new Error(`dura más de ${MAX_SEG_VIDEO} segundos`);
    const ruta = `${uid}/${id}.${ext}`;
    const rutaPortada = `${uid}/${id}.jpg`;
    const { error: e1 } = await supabase.storage.from(BUCKET_GALERIA).upload(ruta, archivo, { contentType: archivo.type });
    if (e1) throw new Error("no se pudo subir");
    const { error: e2 } = await supabase.storage
      .from(BUCKET_GALERIA)
      .upload(rutaPortada, portada, { contentType: "image/jpeg" });
    const { error: e3 } = e2
      ? { error: e2 }
      : await supabase.from("galeria").insert({ tipo: "video", ruta, portada: rutaPortada, duracion_s: Math.round(duracion * 10) / 10 });
    if (e3) {
      await supabase.storage.from(BUCKET_GALERIA).remove([ruta, rutaPortada]);
      throw new Error("no se pudo guardar");
    }
  }

  async function subir(archivos: FileList | null) {
    if (!archivos?.length) return;
    const lista = [...archivos].slice(0, 10);
    setErrores([]);
    setSubiendo(lista.length);
    const fallas: string[] = [];
    for (const archivo of lista) {
      try {
        await subirUno(archivo);
      } catch (e) {
        fallas.push(`${archivo.name}: ${e instanceof Error ? e.message : "no se pudo subir"}`);
      }
      setSubiendo((n) => n - 1);
    }
    setErrores(fallas);
    if (entrada.current) entrada.current.value = "";
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 rounded-2xl bg-superficie p-4 ring-1 ring-borde">
        <button
          onClick={() => entrada.current?.click()}
          disabled={subiendo > 0}
          className="flex h-12 items-center justify-center gap-2 rounded-xl bg-acento font-semibold text-white active:scale-95 disabled:opacity-60"
        >
          {subiendo > 0 ? (
            <>
              <Loader2 className="size-5 animate-spin" /> Subiendo {subiendo}…
            </>
          ) : (
            <>
              <ImagePlus className="size-5" /> Subir fotos o videos
            </>
          )}
        </button>
        <p className="text-sm text-texto-suave">
          Lo que subas se mezcla al azar con las fotos diarias de Inicio (con aviso a todos) y se vota en su turno. Nadie lo
          ve antes de que salga. Videos de hasta {MAX_SEG_VIDEO} segundos y {MAX_MB_VIDEO} MB. Hasta 10 por vez.
        </p>
        <input
          ref={entrada}
          type="file"
          accept="image/*,video/mp4,video/quicktime,video/webm"
          multiple
          hidden
          onChange={(e) => subir(e.target.files)}
        />
        {errores.length > 0 && (
          <ul className="text-sm text-red-600">
            {errores.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
      </div>

      <h2 className="text-lg font-bold">{esAdmin ? "Todo lo subido (lo ven solo los admins)" : "Lo que subiste"}</h2>
      {items.length === 0 ? (
        <p className="text-center text-texto-suave">Todavía no hay nada. ¡Subí la primera!</p>
      ) : (
        <div className="grid grid-cols-3 gap-1.5">
          {items.map((it) => (
            <button
              key={it.id}
              onClick={() => setAbierto(it)}
              className="relative aspect-square overflow-hidden rounded-lg bg-superficie"
              aria-label={`${it.tipo === "video" ? "Video" : "Foto"} de ${apodos[it.perfil_id] ?? "alguien"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- miniatura del bucket */}
              <img src={miniaturaGaleria(it)} alt="" loading="lazy" className="size-full object-cover" />
              <span
                className={`absolute left-1 top-1 rounded-full px-1.5 py-0.5 text-[11px] font-semibold text-white ${
                  salieron.includes(it.id) ? "bg-acento" : "bg-black/60"
                }`}
              >
                {salieron.includes(it.id) ? "Ya salió" : "En espera"}
              </span>
              {it.tipo === "video" && (
                <span className="absolute bottom-1 right-1 flex items-center gap-0.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                  <Play className="size-3 fill-white" /> {Math.round(it.duracion_s ?? 0)}s
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {abierto && (
        <Visor
          item={abierto}
          autor={apodos[abierto.perfil_id] ?? "alguien"}
          salio={salieron.includes(abierto.id)}
          puedeBorrar={abierto.perfil_id === uid || esAdmin}
          alCerrar={() => setAbierto(null)}
          alBorrar={() => {
            setAbierto(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function Visor({
  item,
  autor,
  salio,
  puedeBorrar,
  alCerrar,
  alBorrar,
}: {
  item: ItemGaleria;
  autor: string;
  salio: boolean;
  puedeBorrar: boolean;
  alCerrar: () => void;
  alBorrar: () => void;
}) {
  const supabase = useMemo(() => crearClienteNavegador(), []);
  const [borrando, setBorrando] = useState(false);
  const [confirmar, setConfirmar] = useState(false);

  useEffect(() => {
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previo;
    };
  }, []);

  async function borrar() {
    setBorrando(true);
    const { error } = await supabase.from("galeria").delete().eq("id", item.id);
    if (!error) await supabase.storage.from(BUCKET_GALERIA).remove([item.ruta, ...(item.portada ? [item.portada] : [])]);
    setBorrando(false);
    alBorrar();
  }

  return (
    <div role="dialog" aria-label="Foto de la galería" className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-black/95">
      <div className="flex items-center justify-between p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] text-white">
        <p className="text-sm">
          {item.tipo === "video" ? "🎬 Video" : "📸 Foto"} de <b>{autor}</b> · {fechaCorta(item.creado_en)}
        </p>
        <button onClick={alCerrar} aria-label="Cerrar" className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-2 text-sm font-semibold">
          <X className="size-4" /> Cerrar
        </button>
      </div>
      <div className="flex min-h-[50vh] flex-1 items-center justify-center px-2">
        {item.tipo === "video" ? (
          <video
            src={urlGaleria(item.ruta)}
            poster={item.portada ? urlGaleria(item.portada) : undefined}
            controls
            autoPlay
            playsInline
            className="max-h-[70vh] max-w-full"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- foto del bucket
          <img src={urlGaleria(item.ruta)} alt={`Foto de ${autor}`} className="max-h-[70vh] max-w-full object-contain" />
        )}
      </div>
      <div className="m-3 overflow-hidden rounded-2xl bg-superficie">
        <p className="p-4 text-sm text-texto-suave">
          {salio
            ? "Ya salió en Inicio. Sus votos están en el Ranking."
            : "Todavía no salió: está esperando su turno en las fotos diarias."}
        </p>
        {puedeBorrar && (
          <div className="border-t border-borde p-4">
            {confirmar ? (
              <div className="flex items-center gap-2">
                <p className="flex-1 text-sm">¿Seguro? Se borra para todos, con sus votos.</p>
                <button onClick={() => setConfirmar(false)} className="rounded-xl px-3 py-2 text-sm font-semibold ring-1 ring-borde">
                  No
                </button>
                <button
                  onClick={borrar}
                  disabled={borrando}
                  className="rounded-xl bg-red-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {borrando ? "Borrando…" : "Sí, borrar"}
                </button>
              </div>
            ) : (
              <button onClick={() => setConfirmar(true)} className="flex items-center gap-1.5 text-sm font-semibold text-red-600">
                <Trash2 className="size-4" /> Borrar {item.tipo === "video" ? "video" : "foto"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

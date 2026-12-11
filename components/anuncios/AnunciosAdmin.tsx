"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Megaphone, Trash2 } from "lucide-react";
import { crearClienteNavegador } from "@/lib/supabase/client";

type Anuncio = { id: number; titulo: string; texto: string; creado_en: string; vence_en: string };

/** Para los admins: publicar un anuncio (sale arriba en Inicio por 7 días y les llega aviso a todos) y borrarlos */
export function AnunciosAdmin({ anuncios }: { anuncios: Anuncio[] }) {
  const supabase = useMemo(() => crearClienteNavegador(), []);
  const router = useRouter();
  const [titulo, setTitulo] = useState("");
  const [texto, setTexto] = useState("");
  const [confirmar, setConfirmar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState("");

  async function publicar() {
    setOcupado(true);
    setMensaje("");
    const { error } = await supabase.from("anuncios").insert({ titulo: titulo.trim(), texto: texto.trim() });
    setOcupado(false);
    setConfirmar(false);
    if (error) {
      setMensaje("No se pudo publicar el anuncio.");
      return;
    }
    setTitulo("");
    setTexto("");
    setMensaje("Publicado: ya les llegó el aviso a todos.");
    router.refresh();
  }

  async function borrar(id: number) {
    await supabase.from("anuncios").delete().eq("id", id);
    router.refresh();
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Megaphone className="size-5 text-amber-600" /> Anuncios <span className="text-xs font-normal text-texto-suave">(solo admins)</span>
      </h2>
      <div className="flex flex-col gap-2 rounded-2xl bg-superficie p-4 ring-1 ring-borde">
        <input
          value={titulo}
          onChange={(e) => setTitulo(e.target.value.slice(0, 80))}
          placeholder="Título (ej: Juntada el sábado)"
          className="h-11 rounded-xl bg-fondo px-3 ring-1 ring-borde"
        />
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value.slice(0, 500))}
          rows={3}
          placeholder="Texto (opcional)"
          className="resize-none rounded-xl bg-fondo px-3 py-2 text-sm ring-1 ring-borde"
        />
        <p className="text-xs text-texto-suave">
          {texto.length}/500 · Sale arriba en Inicio por 7 días y les llega un aviso a todos.
        </p>
        {confirmar ? (
          <div className="flex gap-2">
            <button
              onClick={publicar}
              disabled={ocupado}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 font-semibold text-white"
            >
              {ocupado && <Loader2 className="size-4 animate-spin" />} Sí, avisar a todos
            </button>
            <button onClick={() => setConfirmar(false)} className="rounded-xl px-4 ring-1 ring-borde">
              No
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmar(true)}
            disabled={!titulo.trim()}
            className="rounded-xl bg-amber-500 py-2.5 font-semibold text-white disabled:opacity-50"
          >
            Publicar anuncio
          </button>
        )}
        {mensaje && <p className="text-sm">{mensaje}</p>}
      </div>
      {anuncios.length > 0 && (
        <ul className="flex flex-col divide-y divide-borde rounded-2xl bg-superficie px-4 ring-1 ring-borde">
          {anuncios.map((a) => {
            return (
              <li key={a.id} className="flex items-start gap-2 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{a.titulo}</p>
                  {a.texto && <p className="truncate text-sm text-texto-suave">{a.texto}</p>}
                  <p className="text-xs text-texto-suave">
                    Hasta el{" "}
                    {new Date(a.vence_en).toLocaleDateString("es-AR", { day: "numeric", month: "short", timeZone: "America/Argentina/Buenos_Aires" })}
                  </p>
                </div>
                <button onClick={() => borrar(a.id)} aria-label="Borrar anuncio" className="text-texto-suave">
                  <Trash2 className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

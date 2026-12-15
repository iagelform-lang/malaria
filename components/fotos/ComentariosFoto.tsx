"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CornerDownRight, Heart, Pencil, Trash2 } from "lucide-react";
import { crearClienteNavegador } from "@/lib/supabase/client";

const MAX = 200;

type Comentario = {
  id: number;
  perfil_id: string;
  texto: string;
  creado_en: string;
  editado_en: string | null;
  respuesta_a: number | null;
};
type Like = { comentario_id: number; perfil_id: string };

/**
 * Comentarios de una foto: cada uno escribe uno (hasta 200 letras, se puede editar o borrar)
 * y se les puede dar "me gusta". Ordenados por me gusta y después por fecha.
 * Cada comentario se puede responder (las respuestas van debajo, en orden de llegada).
 */
export function ComentariosFoto({ clave, uid, oscuro = false }: { clave: string; uid: string | null; oscuro?: boolean }) {
  const supabase = useMemo(() => crearClienteNavegador(), []);
  const [comentarios, setComentarios] = useState<Comentario[]>([]);
  const [likes, setLikes] = useState<Like[]>([]);
  const [apodos, setApodos] = useState<Record<string, string>>({});
  const [esAdmin, setEsAdmin] = useState(false);
  const [texto, setTexto] = useState("");
  const [editando, setEditando] = useState(false);
  const [respondiendo, setRespondiendo] = useState<number | null>(null);
  const [textoResp, setTextoResp] = useState("");
  const [editandoResp, setEditandoResp] = useState<number | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    const { data: cs } = await supabase
      .from("fotos_comentarios")
      .select("id, perfil_id, texto, creado_en, editado_en, respuesta_a")
      .eq("clave", clave);
    const lista = (cs ?? []) as Comentario[];
    const ids = lista.map((c) => c.id);
    const [{ data: ls }, { data: ps }] = await Promise.all([
      ids.length
        ? supabase.from("fotos_comentarios_likes").select("comentario_id, perfil_id").in("comentario_id", ids)
        : Promise.resolve({ data: [] as Like[] }),
      supabase.from("perfiles").select("id, apodo, rol"),
    ]);
    setComentarios(lista);
    setLikes((ls ?? []) as Like[]);
    setApodos(Object.fromEntries((ps ?? []).map((p) => [p.id, p.apodo])));
    setEsAdmin((ps ?? []).some((p) => p.id === uid && p.rol === "admin"));
  }, [supabase, clave, uid]);

  useEffect(() => {
    const t = setTimeout(cargar, 0);
    return () => clearTimeout(t);
  }, [cargar]);

  const principales = comentarios.filter((c) => c.respuesta_a === null);
  const respuestasDe = (id: number) =>
    comentarios.filter((c) => c.respuesta_a === id).sort((a, b) => a.creado_en.localeCompare(b.creado_en));
  const mio = principales.find((c) => c.perfil_id === uid) ?? null;
  const cuantos = (id: number) => likes.filter((l) => l.comentario_id === id).length;
  const meGusta = (id: number) => likes.some((l) => l.comentario_id === id && l.perfil_id === uid);
  const ordenados = [...principales].sort((a, b) => cuantos(b.id) - cuantos(a.id) || a.creado_en.localeCompare(b.creado_en));

  async function enviar() {
    const t = texto.trim();
    if (!t || t.length > MAX) return;
    setEnviando(true);
    setError("");
    const { error } =
      mio && editando
        ? await supabase.from("fotos_comentarios").update({ texto: t }).eq("id", mio.id)
        : await supabase.from("fotos_comentarios").insert({ clave, texto: t });
    setEnviando(false);
    if (error) {
      setError("No se pudo guardar el comentario.");
      return;
    }
    setTexto("");
    setEditando(false);
    cargar();
  }

  async function enviarRespuesta(padre: number) {
    const t = textoResp.trim();
    if (!t || t.length > MAX) return;
    setEnviando(true);
    setError("");
    const { error } = editandoResp
      ? await supabase.from("fotos_comentarios").update({ texto: t }).eq("id", editandoResp)
      : await supabase.from("fotos_comentarios").insert({ clave, texto: t, respuesta_a: padre });
    setEnviando(false);
    if (error) {
      setError("No se pudo guardar la respuesta.");
      return;
    }
    cerrarRespuesta();
    cargar();
  }

  function abrirRespuesta(padre: number, mencion?: string) {
    setRespondiendo(padre);
    setEditandoResp(null);
    setTextoResp(mencion ? `@${mencion} ` : "");
  }

  function cerrarRespuesta() {
    setRespondiendo(null);
    setEditandoResp(null);
    setTextoResp("");
  }

  async function borrar(id: number) {
    const { error } = await supabase.from("fotos_comentarios").delete().eq("id", id);
    if (error) setError("No se pudo borrar.");
    cargar();
  }

  async function alternarLike(id: number) {
    if (!uid) return;
    const yaEsta = meGusta(id);
    setLikes((ls) => (yaEsta ? ls.filter((l) => !(l.comentario_id === id && l.perfil_id === uid)) : [...ls, { comentario_id: id, perfil_id: uid }]));
    const { error } = yaEsta
      ? await supabase.from("fotos_comentarios_likes").delete().eq("comentario_id", id).eq("perfil_id", uid)
      : await supabase.from("fotos_comentarios_likes").insert({ comentario_id: id });
    if (error) cargar();
  }

  const suave = oscuro ? "text-white/60" : "text-texto-suave";
  const borde = oscuro ? "ring-white/20 bg-white/10 text-white placeholder:text-white/40" : "ring-borde bg-fondo";

  function fila(c: Comentario, padre?: number) {
    const esMio = c.perfil_id === uid;
    return (
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm">
            <b>{apodos[c.perfil_id] ?? "Alguien"}</b> <span className="break-words">{c.texto}</span>
          </p>
          <p className={`flex flex-wrap gap-3 text-xs ${suave}`}>
            {c.editado_en && <span>editado</span>}
            {uid && (
              <button
                onClick={() => abrirRespuesta(padre ?? c.id, padre ? apodos[c.perfil_id] : undefined)}
                className="inline-flex items-center gap-1"
              >
                <CornerDownRight className="size-3" /> Responder
              </button>
            )}
            {esMio && (
              <button
                onClick={() => {
                  if (padre) {
                    setRespondiendo(padre);
                    setEditandoResp(c.id);
                    setTextoResp(c.texto);
                  } else {
                    setTexto(c.texto);
                    setEditando(true);
                  }
                }}
                className="inline-flex items-center gap-1"
              >
                <Pencil className="size-3" /> Editar
              </button>
            )}
            {(esMio || esAdmin) && (
              <button onClick={() => borrar(c.id)} className="inline-flex items-center gap-1">
                <Trash2 className="size-3" /> Borrar
              </button>
            )}
          </p>
        </div>
        <button
          onClick={() => alternarLike(c.id)}
          aria-label={meGusta(c.id) ? "Sacar me gusta" : "Me gusta"}
          aria-pressed={meGusta(c.id)}
          className="flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-sm active:scale-95"
        >
          <Heart className={`size-4 ${meGusta(c.id) ? "fill-red-500 text-red-500" : suave}`} />
          {cuantos(c.id) > 0 && <span>{cuantos(c.id)}</span>}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="font-semibold">
        Comentarios{comentarios.length > 0 && <span className={`font-normal ${suave}`}> · {comentarios.length}</span>}
      </p>

      {ordenados.length === 0 && <p className={`text-sm ${suave}`}>Nadie comentó todavía.</p>}
      <ul className="flex flex-col gap-3">
        {ordenados.map((c) => (
          <li key={c.id} className="flex flex-col gap-2">
            {fila(c)}
            {(respuestasDe(c.id).length > 0 || respondiendo === c.id) && (
              <ul className={`ml-4 flex flex-col gap-2 border-l pl-3 ${oscuro ? "border-white/20" : "border-borde"}`}>
                {respuestasDe(c.id).map((r) => (
                  <li key={r.id}>
                    {fila(r, c.id)}
                  </li>
                ))}
                {respondiendo === c.id && (
                  <li>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        enviarRespuesta(c.id);
                      }}
                      className="flex flex-col gap-1.5"
                    >
                      <textarea
                        autoFocus
                        value={textoResp}
                        onChange={(e) => setTextoResp(e.target.value.slice(0, MAX))}
                        rows={2}
                        placeholder={`Respondele a ${apodos[c.perfil_id] ?? "Alguien"}…`}
                        className={`resize-none rounded-xl px-3 py-2 text-sm ring-1 ${borde}`}
                      />
                      <div className="flex items-center justify-between">
                        <span className={`text-xs ${suave}`}>
                          {textoResp.length}/{MAX}
                        </span>
                        <div className="flex gap-2">
                          <button type="button" onClick={cerrarRespuesta} className={`rounded-xl px-3 py-1.5 text-sm ${suave}`}>
                            Cancelar
                          </button>
                          <button
                            disabled={!textoResp.trim() || enviando}
                            className="rounded-xl bg-acento px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
                          >
                            {enviando ? "Guardando…" : editandoResp ? "Guardar" : "Responder"}
                          </button>
                        </div>
                      </div>
                    </form>
                  </li>
                )}
              </ul>
            )}
          </li>
        ))}
      </ul>

      {uid && (!mio || editando) && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            enviar();
          }}
          className="flex flex-col gap-1.5"
        >
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value.slice(0, MAX))}
            rows={2}
            placeholder="Escribí un comentario…"
            className={`resize-none rounded-xl px-3 py-2 text-sm ring-1 ${borde}`}
          />
          <div className="flex items-center justify-between">
            <span className={`text-xs ${suave}`}>
              {texto.length}/{MAX}
            </span>
            <div className="flex gap-2">
              {editando && (
                <button
                  type="button"
                  onClick={() => {
                    setEditando(false);
                    setTexto("");
                  }}
                  className={`rounded-xl px-3 py-1.5 text-sm ${suave}`}
                >
                  Cancelar
                </button>
              )}
              <button
                disabled={!texto.trim() || enviando}
                className="rounded-xl bg-acento px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {enviando ? "Guardando…" : editando ? "Guardar" : "Comentar"}
              </button>
            </div>
          </div>
        </form>
      )}
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { Undo2 } from "lucide-react";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { Avatar } from "@/components/ui/Avatar";

export type FilaMasu = { id: number; perfil_id: string; cantidad: number; sumado_por: string; creado_en: string };
type Perfil = { id: string; apodo: string; activo: boolean };

/** 3.5 → "3½", 0.5 → "½" */
export function porros(n: number) {
  const enteros = Math.floor(n + 1e-9);
  const medio = n - enteros >= 0.5 - 1e-9;
  return `${enteros > 0 || !medio ? enteros : ""}${medio ? "½" : ""}`;
}

/** Primer día del mes actual en Buenos Aires, como "AAAA-MM" para comparar */
function mesBA(iso: string | number) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit" }).format(
    new Date(iso),
  );
}

function haceCuanto(iso: string) {
  const min = (Date.now() - new Date(iso).getTime()) / 60000;
  if (min < 1) return "recién";
  if (min < 60) return `hace ${Math.round(min)} min`;
  if (min < 60 * 24) return `hace ${Math.floor(min / 60)} h`;
  return new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "short", timeZone: "America/Argentina/Buenos_Aires" });
}

/** Tabla de porros por persona (este mes / siempre), con +½ y +1 al lado de cada nombre */
export function Masu({
  perfiles,
  filasIniciales,
  uid,
  esAdmin,
}: {
  perfiles: Perfil[];
  filasIniciales: FilaMasu[];
  uid: string | null;
  esAdmin: boolean;
}) {
  const supabase = useMemo(() => crearClienteNavegador(), []);
  const [filas, setFilas] = useState(filasIniciales);
  const [periodo, setPeriodo] = useState<"mes" | "siempre">("mes");
  const [ultimo, setUltimo] = useState<{ id: number; texto: string } | null>(null);
  const [error, setError] = useState("");
  const [esteMes] = useState(() => mesBA(Date.now()));
  const apodoDe = useMemo(() => new Map(perfiles.map((p) => [p.id, p.apodo])), [perfiles]);

  // si otro suma o deshace, se actualiza solo
  useEffect(() => {
    const recargar = async () => {
      const { data } = await supabase
        .from("masu")
        .select("id, perfil_id, cantidad, sumado_por, creado_en")
        .order("creado_en", { ascending: false });
      if (data) setFilas(data.map((f) => ({ ...f, cantidad: Number(f.cantidad) })) as FilaMasu[]);
    };
    const canal = supabase
      .channel("masu")
      .on("postgres_changes", { event: "*", schema: "public", table: "masu" }, recargar)
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, [supabase]);

  const enPeriodo = periodo === "mes" ? filas.filter((f) => mesBA(f.creado_en) === esteMes) : filas;
  const totalDe = new Map<string, number>();
  for (const f of enPeriodo) totalDe.set(f.perfil_id, (totalDe.get(f.perfil_id) ?? 0) + f.cantidad);
  const tabla = perfiles
    .filter((p) => p.activo || totalDe.has(p.id))
    .map((p) => ({ ...p, total: totalDe.get(p.id) ?? 0 }))
    .sort((a, b) => b.total - a.total || a.apodo.localeCompare(b.apodo));
  const totalGrupo = enPeriodo.reduce((s, f) => s + f.cantidad, 0);

  async function sumar(perfil: Perfil, cantidad: 0.5 | 1) {
    if (!uid) return;
    setError("");
    const { data, error } = await supabase
      .from("masu")
      .insert({ perfil_id: perfil.id, cantidad })
      .select("id, perfil_id, cantidad, sumado_por, creado_en")
      .single();
    if (error || !data) {
      setError("No se pudo sumar. Probá de nuevo.");
      return;
    }
    setFilas((fs) => (fs.some((f) => f.id === data.id) ? fs : [{ ...data, cantidad: Number(data.cantidad) } as FilaMasu, ...fs]));
    setUltimo({ id: data.id, texto: `Le sumaste ${porros(cantidad)} a ${perfil.apodo}` });
  }

  async function deshacer(id: number) {
    setError("");
    const { error } = await supabase.from("masu").delete().eq("id", id);
    if (error) {
      setError("No se pudo deshacer.");
      return;
    }
    setFilas((fs) => fs.filter((f) => f.id !== id));
    setUltimo((u) => (u?.id === id ? null : u));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-superficie p-1 ring-1 ring-borde">
        {(["mes", "siempre"] as const).map((p) => (
          <button
            key={p}
            onClick={() => setPeriodo(p)}
            className={`h-10 rounded-xl text-sm font-semibold ${periodo === p ? "bg-green-600 text-white" : "text-texto-suave"}`}
          >
            {p === "mes" ? "Este mes" : "De siempre"}
          </button>
        ))}
      </div>

      <p className="text-center text-texto-suave">
        Entre todos: <b className="text-lg text-green-600">{porros(totalGrupo)}</b> {totalGrupo === 1 ? "porro" : "porros"}
        {periodo === "mes" ? " este mes" : ""}
      </p>

      {ultimo && (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-green-600/15 px-4 py-3 text-sm">
          <span>{ultimo.texto}</span>
          <button onClick={() => deshacer(ultimo.id)} className="flex items-center gap-1 font-semibold text-green-700 dark:text-green-400">
            <Undo2 className="size-4" /> Deshacer
          </button>
        </div>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}

      <ol className="flex flex-col gap-2">
        {tabla.map((p, i) => (
          <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-superficie p-3 ring-1 ring-borde">
            <span className="w-5 text-center font-black text-texto-suave">{i + 1}</span>
            <Avatar apodo={p.apodo} apagado={!p.activo} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{p.apodo}</p>
              <p className="text-sm text-texto-suave">
                <b className="text-base text-green-600">{porros(p.total)}</b> {p.total === 1 ? "porro" : "porros"}
              </p>
            </div>
            {p.activo && (
              <div className="flex gap-1.5">
                <button
                  onClick={() => sumar(p, 0.5)}
                  aria-label={`Sumarle medio porro a ${p.apodo}`}
                  className="h-11 min-w-11 rounded-xl bg-fondo px-2 font-bold ring-1 ring-borde active:scale-95"
                >
                  +½
                </button>
                <button
                  onClick={() => sumar(p, 1)}
                  aria-label={`Sumarle un porro a ${p.apodo}`}
                  className="h-11 min-w-11 rounded-xl bg-green-600 px-2 font-bold text-white active:scale-95"
                >
                  +1
                </button>
              </div>
            )}
          </li>
        ))}
      </ol>

      {filas.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">Últimos sumados</h2>
          <ul className="flex flex-col divide-y divide-borde rounded-2xl bg-superficie px-4 ring-1 ring-borde">
            {filas.slice(0, 15).map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <span>
                  <b>{apodoDe.get(f.sumado_por) ?? "Alguien"}</b> le sumó {porros(f.cantidad)} a <b>{apodoDe.get(f.perfil_id) ?? "alguien"}</b>
                  <span className="text-texto-suave"> · {haceCuanto(f.creado_en)}</span>
                </span>
                {(f.sumado_por === uid || esAdmin) && (
                  <button onClick={() => deshacer(f.id)} aria-label="Deshacer" className="shrink-0 text-texto-suave">
                    <Undo2 className="size-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

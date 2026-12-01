import { Suspense } from "react";
import { usuarioActual } from "@/lib/sesion";
import { promedioTexto, rutaFotoQuieta } from "@/lib/cuentaRegresiva";
import { miniaturaGaleria } from "@/lib/galeria";

export default function RankingFotosPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Ranking de fotos</h1>
        <p className="text-sm text-texto-suave">Las fotos fijas se puntúan mientras salen en Inicio; las de la galería, cuando quieran. Lo que no votaste todavía (la de ahora y las de la galería) aparece acá cuando lo votás. Para entrar al ranking, una foto necesita 3 votos.</p>
      </div>
      <Suspense
        fallback={
          <div className="flex flex-col gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-2xl bg-superficie" />
            ))}
          </div>
        }
      >
        <Ranking />
      </Suspense>
    </div>
  );
}

/** Votos mínimos para entrar al ranking (con menos, van a "Con pocos votos") */
const MIN_VOTOS = 3;

type Fila = { clave: string; img: string; esVideo: boolean; votos: { apodo: string; puntaje: number }[]; promedio: number };

async function Ranking() {
  const { supabase } = await usuarioActual();
  const [{ data: puntajes }, { data: perfiles }, { data: galeria }] = await Promise.all([
    supabase.from("fotos_puntajes").select("clave, perfil_id, puntaje"),
    supabase.from("perfiles").select("id, apodo"),
    supabase.from("galeria").select("id, tipo, ruta, portada"),
  ]);
  const apodoDe = new Map((perfiles ?? []).map((p) => [p.id, p.apodo]));
  const deGaleria = new Map((galeria ?? []).map((g) => [`g:${g.id}`, g]));

  const porClave = new Map<string, Fila["votos"]>();
  for (const v of puntajes ?? []) {
    if (!porClave.has(v.clave)) porClave.set(v.clave, []);
    porClave.get(v.clave)!.push({ apodo: apodoDe.get(v.perfil_id) ?? "Alguien", puntaje: v.puntaje });
  }
  const filas: Fila[] = [...porClave.entries()]
    .flatMap(([clave, votos]) => {
      const g = deGaleria.get(clave);
      const img = clave.startsWith("f:") ? rutaFotoQuieta(Number(clave.slice(2))) : g ? miniaturaGaleria(g) : null;
      if (!img) return [];
      return [
        {
          clave,
          img,
          esVideo: g?.tipo === "video",
          votos: votos.sort((a, b) => b.puntaje - a.puntaje || a.apodo.localeCompare(b.apodo)),
          promedio: votos.reduce((s, v) => s + v.puntaje, 0) / votos.length,
        },
      ];
    })
    .sort((a, b) => b.promedio - a.promedio || b.votos.length - a.votos.length || a.clave.localeCompare(b.clave));

  if (filas.length === 0)
    return (
      <p className="rounded-2xl bg-superficie p-6 text-center text-texto-suave ring-1 ring-borde">
        Todavía nadie puntuó ninguna foto. Votá la que está saliendo en Inicio o las de la galería.
      </p>
    );

  const principales = filas.filter((f) => f.votos.length >= MIN_VOTOS);
  const pocos = filas.filter((f) => f.votos.length < MIN_VOTOS);

  return (
    <div className="flex flex-col gap-6">
      {principales.length > 0 ? (
        <Lista filas={principales} numerada />
      ) : (
        <p className="rounded-2xl bg-superficie p-6 text-center text-texto-suave ring-1 ring-borde">
          Todavía ninguna foto llegó a {MIN_VOTOS} votos.
        </p>
      )}
      {pocos.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-bold">Con pocos votos</h2>
          <p className="-mt-1 text-sm text-texto-suave">
            Menos de {MIN_VOTOS} votos: no entran al ranking hasta llegar a {MIN_VOTOS}.
          </p>
          <Lista filas={pocos} />
        </section>
      )}
    </div>
  );
}

function Lista({ filas, numerada = false }: { filas: Fila[]; numerada?: boolean }) {
  return (
    <ol className="flex flex-col gap-2">
      {filas.map((f, i) => (
        <li key={f.clave} className="flex items-center gap-3 rounded-2xl bg-superficie p-2 pr-4 ring-1 ring-borde">
          {numerada && <span className="w-7 text-center text-lg font-black text-texto-suave">{i + 1}</span>}
          {/* eslint-disable-next-line @next/next/no-img-element -- foto estática ya optimizada */}
          <img src={f.img} alt={f.esVideo ? "Video" : "Foto"} loading="lazy" className="size-20 shrink-0 rounded-xl object-cover" />
          <div className="min-w-0 flex-1">
            <p className="text-2xl font-black text-acento">
              {promedioTexto(f.votos)}
              <span className="ml-1 text-sm font-normal text-texto-suave">
                · {f.votos.length} {f.votos.length === 1 ? "voto" : "votos"}
              </span>
            </p>
            <p className="truncate text-sm text-texto-suave">{f.votos.map((v) => `${v.apodo} ${v.puntaje}`).join(" · ")}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

import { Suspense } from "react";
import { usuarioActual } from "@/lib/sesion";
import { rutaFoto, rutaFotoQuieta } from "@/lib/cuentaRegresiva";
import { miniaturaGaleria, urlGaleria } from "@/lib/galeria";
import { ListaRanking, type FilaRanking as Fila } from "@/components/fotos/ListaRanking";

export default function RankingFotosPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Ranking de fotos</h1>
        <p className="text-sm text-texto-suave">Cada foto se vota mientras sale en Inicio. La que está saliendo ahora aparece acá cuando la votás. Para entrar al ranking, una foto necesita 3 votos.</p>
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


async function Ranking() {
  const { supabase, uid } = await usuarioActual();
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
      const n = clave.startsWith("f:") ? Number(clave.slice(2)) : null;
      const img = n !== null ? rutaFotoQuieta(n) : g ? miniaturaGaleria(g) : null;
      if (!img) return [];
      return [
        {
          clave,
          img,
          grande: n !== null ? rutaFoto(n) : urlGaleria(g!.ruta),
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
        Todavía nadie puntuó ninguna foto. Votá la que está saliendo en Inicio.
      </p>
    );

  const principales = filas.filter((f) => f.votos.length >= MIN_VOTOS);
  const pocos = filas.filter((f) => f.votos.length < MIN_VOTOS);

  return (
    <div className="flex flex-col gap-6">
      {principales.length > 0 ? (
        <ListaRanking filas={principales} numerada uid={uid ?? null} />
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
          <ListaRanking filas={pocos} uid={uid ?? null} />
        </section>
      )}
    </div>
  );
}

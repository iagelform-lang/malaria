"use client";

import { useEffect, useMemo, useState } from "react";
import { LoaderCircle, MapPin } from "lucide-react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { PREFIJO_QR } from "@/lib/constantes";

/**
 * Arrancó la juntada y dijiste que ibas: el QR aparece arriba de todo en Inicio,
 * listo para que el anfitrión lo escanee. Cuando te escanean, desaparece solo.
 */
export function QrLlegada({
  uid,
  token,
  nombre,
  juntadaId,
  hayCasa,
}: {
  uid: string;
  token: string;
  nombre: string;
  juntadaId: string;
  hayCasa: boolean;
}) {
  const [ubicando, setUbicando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const supabase = useMemo(() => crearClienteNavegador(), []);
  const router = useRouter();

  useEffect(() => {
    const canal = supabase
      .channel(`mi-llegada-${uid}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "asistencias", filter: `perfil_id=eq.${uid}` },
        () => router.refresh(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, [supabase, uid, router]);

  function llegue() {
    if (!("geolocation" in navigator)) {
      setMensaje("Este navegador no puede usar la ubicación. Mostrá el QR.");
      return;
    }
    setUbicando(true);
    setMensaje("");
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        const { error } = await supabase.rpc("llegue_por_gps", {
          p_juntada_id: juntadaId,
          p_lat: p.coords.latitude,
          p_lng: p.coords.longitude,
        });
        setUbicando(false);
        if (!error) {
          router.refresh();
          return;
        }
        const lejos = error.message.match(/LEJOS:(\d+)/);
        setMensaje(
          lejos
            ? `Estás a ${Number(lejos[1]) >= 1000 ? `${(Number(lejos[1]) / 1000).toFixed(1)} km` : `${lejos[1]} m`} de la casa. Cuando llegues, probá de nuevo.`
            : error.message.includes("SIN_CASA")
              ? "El anfitrión no cargó su casa en el Mapa. Mostrá el QR."
              : "No se pudo marcar. Probá de nuevo o mostrá el QR.",
        );
      },
      (e) => {
        setUbicando(false);
        setMensaje(
          e.code === e.PERMISSION_DENIED
            ? "El celular no le da permiso a la app para usar tu ubicación. Mostrá el QR o habilitalo en Ajustes."
            : "No pudimos leer tu ubicación. Probá de nuevo o mostrá el QR.",
        );
      },
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 },
    );
  }

  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-acento bg-superficie p-5 text-center shadow-sm">
      <p className="text-lg font-bold">¡Arrancó {nombre}!</p>
      <p className="-mt-2 text-sm text-texto-suave">Al llegar, mostrale este QR a alguien que ya esté adentro</p>
      {/* fondo blanco siempre, para que la cámara lo lea bien */}
      <div className="rounded-2xl bg-white p-4">
        <QRCodeSVG value={`${PREFIJO_QR}${token}`} size={240} level="M" marginSize={0} />
      </div>
      <p className="text-xs text-texto-suave">Subí el brillo si no lo lee</p>
      {hayCasa && (
        <>
          <div className="flex w-full items-center gap-3 text-xs text-texto-suave">
            <span className="h-px flex-1 bg-borde" /> o si no hay nadie todavía <span className="h-px flex-1 bg-borde" />
          </div>
          <button
            type="button"
            onClick={llegue}
            disabled={ubicando}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-acento py-3 font-semibold text-white disabled:opacity-60"
          >
            {ubicando ? <LoaderCircle className="size-5 animate-spin" /> : <MapPin className="size-5" />}
            Llegué (con mi ubicación)
          </button>
        </>
      )}
      {mensaje && <p className="text-sm text-red-600">{mensaje}</p>}
    </div>
  );
}

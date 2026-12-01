import { FotoAmpliable } from "@/components/inicio/FotoAmpliable";
import type { MediaTurno } from "@/lib/galeria";

/** Lo que sale en el turno: una foto (se amplía al tocarla) o un video */
export function MediaTurnoVista({ media, alt }: { media: MediaTurno; alt: string }) {
  if (media.tipo === "video")
    return (
      <video
        src={media.src}
        poster={media.portada}
        controls
        playsInline
        preload="metadata"
        className="aspect-[4/5] max-h-[65vh] w-full bg-black object-contain"
      />
    );
  return <FotoAmpliable src={media.src} alt={alt} />;
}

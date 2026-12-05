/* Imagen o video desde un bucket público de Supabase. */
import { publicUrl, type PublicBucket } from "@/lib/media";
import { VideoPlayer } from "./VideoPlayer";

export function Media({
  bucket, path, kind, alt = "", poster, className = "", priority = false, play = "auto", sound = false, soundPosition = "bottom",
}: {
  bucket: PublicBucket;
  path: string | null;
  kind?: "photo" | "video" | null;
  alt?: string;
  poster?: string | null;
  className?: string;
  priority?: boolean;
  /** auto: en bucle siempre · hover: al pasar el cursor / al entrar en pantalla en celular */
  play?: "auto" | "hover";
  /** Muestra el botón para escuchar el audio original */
  sound?: boolean;
  soundPosition?: "bottom" | "top";
}) {
  const src = publicUrl(bucket, path);
  if (!src) return <div className={`bg-beige ${className}`} aria-hidden />;
  const isVideo = kind ? kind === "video" : /\.(mp4|webm|mov)$/i.test(path ?? "");
  if (isVideo) {
    return (
      <VideoPlayer src={src} poster={publicUrl(bucket, poster) ?? undefined} className={className} label={alt || undefined}
        play={play} sound={sound} soundPosition={soundPosition} preload={priority ? "auto" : "metadata"} />
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={`object-cover ${className}`} src={src} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" />;
}

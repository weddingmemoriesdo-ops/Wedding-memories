/* Imagen o video desde un bucket público de Supabase. */
import { publicUrl, type PublicBucket } from "@/lib/media";
import { HoverVideo } from "./HoverVideo";

export function Media({
  bucket, path, kind, alt = "", poster, className = "", priority = false, play = "auto",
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
}) {
  const src = publicUrl(bucket, path);
  if (!src) return <div className={`bg-beige ${className}`} aria-hidden />;
  const isVideo = kind ? kind === "video" : /\.(mp4|webm|mov)$/i.test(path ?? "");
  if (isVideo) {
    if (play === "hover") return <HoverVideo src={src} poster={publicUrl(bucket, poster) ?? undefined} className={className} label={alt || undefined} />;
    return (
      <video className={`object-cover ${className}`} src={src} poster={publicUrl(bucket, poster) ?? undefined}
        autoPlay muted loop playsInline preload={priority ? "auto" : "metadata"} aria-label={alt || undefined} />
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={`object-cover ${className}`} src={src} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" />;
}

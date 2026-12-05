/**
 * Marco editorial para fotos y videos con proporción fija.
 * Si aún no hay material propio, muestra un bloque de color de la marca con marcas de corte.
 * En desarrollo también muestra qué foto o video va ahí; en producción, solo el bloque.
 */
import type { PublicBucket } from "@/lib/media";
import { Media } from "./Media";

type Tone = "beige" | "black" | "wine" | "onblack";
const TONE: Record<Tone, { bg: string; ink: string }> = {
  beige: { bg: "bg-beige", ink: "border-black/50 text-black/60" },
  black: { bg: "bg-black", ink: "border-white/60 text-white/70" },
  wine: { bg: "bg-wine", ink: "border-white/70 text-white/80" },
  onblack: { bg: "bg-white/10", ink: "border-white/60 text-white/70" },
};

export function Frame({
  bucket, path, kind, alt = "", ratio = "4 / 5", tone = "beige", note, className = "", play = "auto", priority, poster, fill = false, sound = false, soundPosition = "bottom",
}: {
  bucket: PublicBucket; path?: string | null; kind?: "photo" | "video" | null; alt?: string; ratio?: string;
  tone?: Tone; note?: string; className?: string; play?: "auto" | "hover"; priority?: boolean; poster?: string | null; fill?: boolean;
  sound?: boolean; soundPosition?: "bottom" | "top";
}) {
  const style = fill ? undefined : { aspectRatio: ratio };
  if (path) {
    return (
      <div className={`relative overflow-hidden ${className}`} style={style}>
        <Media bucket={bucket} path={path} kind={kind} alt={alt} poster={poster} play={play} priority={priority} sound={sound} soundPosition={soundPosition} className="absolute inset-0 h-full w-full" />
      </div>
    );
  }
  const t = TONE[tone];
  const showNote = process.env.NODE_ENV !== "production" && note;
  return (
    <div className={`relative ${t.bg} ${className}`} style={style} aria-hidden>
      <span className={`absolute left-2.5 top-2.5 h-3.5 w-3.5 border-l border-t ${t.ink}`} />
      <span className={`absolute right-2.5 top-2.5 h-3.5 w-3.5 border-r border-t ${t.ink}`} />
      <span className={`absolute bottom-2.5 left-2.5 h-3.5 w-3.5 border-b border-l ${t.ink}`} />
      <span className={`absolute bottom-2.5 right-2.5 h-3.5 w-3.5 border-b border-r ${t.ink}`} />
      {showNote && <span className={`absolute inset-x-4 bottom-4 text-[10px] uppercase leading-relaxed tracking-[0.2em] ${t.ink}`}>{note} — sustituir</span>}
    </div>
  );
}

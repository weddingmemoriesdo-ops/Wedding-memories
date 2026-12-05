/* Logotipo oficial de Wedding Memories (archivos en /public/brand). */
type Variant = "color" | "white" | "full" | "full-white";
const FILE: Record<Variant, { src: string; w: number; h: number }> = {
  color: { src: "/brand/logo.png", w: 900, h: 138 },
  white: { src: "/brand/logo-white.png", w: 900, h: 138 },
  full: { src: "/brand/logo-full.png", w: 1400, h: 334 },
  "full-white": { src: "/brand/logo-full-white.png", w: 1400, h: 334 },
};

export function Logo({ variant = "color", className = "", alt = "Wedding Memories" }: { variant?: Variant; className?: string; alt?: string }) {
  const f = FILE[variant];
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={f.src} width={f.w} height={f.h} alt={alt} className={`block h-auto max-w-full ${className}`} decoding="async" />;
}

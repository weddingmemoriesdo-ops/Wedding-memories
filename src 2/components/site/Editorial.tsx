/* Piezas tipográficas compartidas de la dirección editorial. */

/** Cinta superior tipo revista: publicación, sección y folio. */
export function Folio({ section, page, dark = false }: { section: string; page?: string; dark?: boolean }) {
  return (
    <div className={`hidden justify-between gap-6 border-b px-5 py-3 text-[10px] uppercase tracking-[0.2em] md:flex md:px-8 ${dark ? "border-white/20 text-white/75" : "border-black/10 text-black/65"}`}>
      <span>Wedding Memories — Nº 01 / {new Date().getFullYear()}</span>
      <span>{section}</span>
      <span>República Dominicana · Destination</span>
      {page && <span>{page}</span>}
    </div>
  );
}

/** Marcador de sección: (02) Manifiesto */
export function Kicker({ n, children, light = false }: { n?: string; children: React.ReactNode; light?: boolean }) {
  return (
    <p className={`text-[11px] uppercase tracking-[0.2em] ${light ? "text-white/85" : "text-wine"}`}>
      {n && <>({n}) </>}{children}
    </p>
  );
}

/** Titular que sube línea por línea al cargar. */
export function LineTitle({ lines, className = "", as: Tag = "h1", baseDelay = 0 }: {
  lines: React.ReactNode[]; className?: string; as?: "h1" | "h2"; baseDelay?: number;
}) {
  return (
    <Tag className={className}>
      {lines.map((l, i) => (
        <span key={i} className="wm-line">
          <span style={{ animationDelay: `${baseDelay + i * 140}ms` }}>{l}</span>
        </span>
      ))}
    </Tag>
  );
}

/** Cinta en movimiento sobre vino. */
export function Ticker({ words }: { words: string[] }) {
  const row = words.map((w) => (
    <span key={w} className="flex items-center">
      <span className="whitespace-nowrap px-6 font-serif text-[28px] italic md:px-7 md:text-[44px]">{w}</span>
      <span aria-hidden className="font-serif text-[18px] md:text-[28px]">✦</span>
    </span>
  ));
  return (
    <section aria-label={words.join(", ")} className="overflow-hidden bg-wine py-3.5 text-white md:py-5">
      <div className="wm-ticker" aria-hidden>{row}{row}</div>
    </section>
  );
}

/** Lista con líneas de puntos, tipo carta de un atelier. */
export function LeaderList({ items }: { items: { label: string; value?: string | null }[] }) {
  return (
    <ul>
      {items.map((it) => (
        <li key={it.label} className="flex items-baseline gap-2.5 py-2.5">
          <span className="font-serif text-[20px] md:text-[22px]">{it.label}</span>
          <span aria-hidden className="flex-1 -translate-y-1 border-b border-dotted border-black/45" />
          {it.value && <span className="text-[11px] uppercase tracking-[0.2em]">{it.value}</span>}
        </li>
      ))}
    </ul>
  );
}

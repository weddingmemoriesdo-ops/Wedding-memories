import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createPublicClient } from "@/lib/supabase/public";
import { publicUrl } from "@/lib/media";
import { formatDate } from "@/lib/dates";
import { Frame } from "@/components/site/Frame";
import { Reveal } from "@/components/site/Reveal";
import { Folio, LineTitle } from "@/components/site/Editorial";

export const revalidate = 300;

type MediaRow = { id: string; storage_path: string; kind: "photo" | "video"; tag: string | null; poster_path: string | null; alt: string | null; caption: string | null; sort_order: number; width: number | null; height: number | null };

/** Capítulos del proyecto, en orden narrativo, a partir de la etiqueta de cada archivo. */
const CHAPTERS: { tag: string | null; title: string; em: string }[] = [
  { tag: "montaje", title: "El", em: "montaje" },
  { tag: "getting_ready", title: "Getting", em: "ready" },
  { tag: "detail", title: "Los", em: "detalles" },
  { tag: "ceremonia", title: "La", em: "ceremonia" },
  { tag: "bouquet", title: "La entrega del", em: "bouquet" },
  { tag: "moment", title: "Los", em: "momentos" },
  { tag: "recepcion", title: "La", em: "recepción" },
  { tag: "behind_the_scenes", title: "Behind the", em: "scenes" },
  { tag: "trend", title: "Wedding", em: "trends" },
  { tag: "recap", title: "El", em: "recap" },
  { tag: null, title: "Más", em: "momentos" },
];

async function getProject(slug: string) {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("portfolio_projects")
    .select("id, slug, title, couple_names, location, event_date, summary, body, cover_path, sort_order, client_type, client_name, portfolio_media(id, storage_path, kind, tag, poster_path, alt, caption, sort_order, width, height)")
    .eq("slug", slug)
    .maybeSingle();
  return data;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getProject((await params).slug);
  if (!p) return {};
  const image = publicUrl("portfolio", p.cover_path);
  return { title: p.couple_names ?? p.title, description: p.summary ?? undefined, openGraph: image ? { images: [image] } : undefined };
}

const ratioOf = (m: MediaRow) => (m.width && m.height ? `${m.width} / ${m.height}` : m.kind === "video" ? "9 / 16" : "4 / 5");
/** Ancho máximo para que la pieza completa quepa en la pantalla de la computadora (sin cortar arriba ni abajo). */
const fitScreen = (m: MediaRow) => {
  const [w, h] = ratioOf(m).split("/").map((x) => Number(x.trim()));
  return { maxWidth: `calc(82svh * ${w} / ${h})` };
};

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const project = await getProject((await params).slug);
  if (!project) notFound();
  const supabase = createPublicClient();
  const media = [...((project.portfolio_media ?? []) as MediaRow[])].sort((a, b) => a.sort_order - b.sort_order);
  const heroVideo = media.find((m) => m.kind === "video" && m.tag === "recap") ?? media.find((m) => m.kind === "video");

  const chapters = CHAPTERS.map((c) => ({ ...c, items: media.filter((m) => (c.tag ? m.tag === c.tag : !m.tag || !CHAPTERS.some((x) => x.tag === m.tag))) }))
    .filter((c) => c.items.length > 0)
    .map((c, i) => ({ ...c, n: String(i + 1).padStart(2, "0"), id: `capitulo-${i + 1}` }));

  // Siguiente boda del archivo (o la primera, para cerrar el ciclo)
  const { data: all } = await supabase.from("portfolio_projects").select("slug, title, couple_names").order("sort_order").order("published_at", { ascending: false, nullsFirst: false });
  const idx = (all ?? []).findIndex((x) => x.slug === project.slug);
  const next = all && all.length > 1 ? all[(idx + 1) % all.length] : null;

  const name = project.couple_names ?? project.title;
  const [first, ...rest] = name.split("&");

  return (
    <article>
      {/* Portada: en el teléfono el video ocupa toda la pantalla (es vertical, igual que el teléfono).
          En computadora el video vertical va completo a la derecha, sin recortes, y el nombre a la izquierda. */}
      <section className="relative h-svh min-h-[640px] overflow-hidden bg-black text-white">
        <div className="wm-wipe absolute inset-0 md:inset-auto md:bottom-0 md:right-[5%] md:top-[76px] md:h-[calc(100%_-_76px)] md:w-auto md:aspect-[9/16]">
          <Frame bucket="portfolio" path={heroVideo?.storage_path ?? project.cover_path} kind={heroVideo ? "video" : "photo"} poster={heroVideo?.poster_path ?? project.cover_path}
            fill className="h-full" tone="onblack" priority alt={name} sound={Boolean(heroVideo)} soundPosition="top" />
          <div className="pointer-events-none absolute inset-0 bg-black/35 md:bg-black/10" />
        </div>
        <div className="absolute inset-x-0 top-16 md:top-[76px]"><Folio section="(05.01) Proyecto" page="p. 26" dark /></div>
        <div className="absolute inset-x-5 bottom-24 grid gap-6 md:bottom-12 md:left-8 md:right-[calc(5%_+_(100svh_-_76px)_*_0.5625_+_2.5rem)]">
          <LineTitle className="text-[17vw] leading-[0.84] tracking-[-0.035em] md:text-[length:min(160px,10vw)]"
            lines={rest.length ? [first.trim(), <span key="b" className="block md:pl-[8%]"><em className="text-wine">&amp;</em> {rest.join("&").trim()}</span>] : [name]} />
          <dl className="text-[10px] uppercase leading-[2.2] tracking-[0.2em] text-white/80">
            {project.client_type === "planner" && <div className="text-white">Contenido para {project.client_name ?? "wedding planner"} · Wedding planner</div>}
            {project.location && <div>{project.location}</div>}
            {project.event_date && <div>{formatDate(project.event_date, "short")}</div>}
            <div>{media.length} piezas</div>
          </dl>
        </div>
      </section>

      {/* Índice de capítulos */}
      {chapters.length > 1 && (
        <nav aria-label="Capítulos" className="sticky top-16 z-20 flex gap-7 overflow-x-auto border-b border-black/10 bg-white/95 px-5 py-1 backdrop-blur md:top-[76px] md:px-8 md:py-4">
          <Link href="/portfolio" className="inline-flex min-h-11 shrink-0 items-center text-[11px] uppercase tracking-[0.2em] md:min-h-0">← Archivo</Link>
          {chapters.map((c) => (
            <a key={c.id} href={`#${c.id}`} className="flex min-h-11 shrink-0 items-center gap-2 text-[11px] uppercase tracking-[0.2em] hover:text-wine md:min-h-0 md:items-baseline">
              <span className="font-serif text-[16px] md:text-[15px] normal-case tracking-normal italic text-wine">{c.n}</span>{c.title} {c.em}
            </a>
          ))}
        </nav>
      )}

      {(project.summary || project.body) && (
        <section className="mx-auto grid max-w-[1600px] gap-6 px-5 py-20 md:px-8 md:py-28 lg:grid-cols-12">
          {project.summary && <p className="font-serif text-[30px] leading-[1.1] md:text-[48px] lg:col-span-7">{project.summary}</p>}
          {project.body && <Reveal className="whitespace-pre-line font-serif text-[19px] leading-[1.7] lg:col-span-4 lg:col-start-9">{project.body}</Reveal>}
        </section>
      )}

      {/* Capítulos: alternan composición y fondo */}
      {chapters.map((c, ci) => {
        const dark = ci % 3 === 1;
        const wine = ci % 3 === 2 && c.items.length <= 2;
        const bg = wine ? "bg-wine text-white" : dark ? "bg-black text-white" : "bg-white";
        return (
          <section key={c.id} id={c.id} className={`scroll-mt-32 ${bg}`}>
            <div className="mx-auto max-w-[1600px] px-5 py-20 md:px-8 md:py-28">
              <div className="mb-12 flex items-end justify-between gap-6">
                <h2 className="text-[56px] leading-[0.9] tracking-[-0.02em] md:text-[110px]">
                  <span className={wine ? "text-white/70" : "text-wine"}>{c.n}</span> {c.title} <em>{c.em}</em>
                </h2>
                <span className="hidden text-[11px] uppercase tracking-[0.2em] opacity-70 md:inline">{c.items.length} piezas</span>
              </div>
              {c.items.length <= 3 ? (
                <div className="grid gap-4 md:grid-cols-12 md:gap-6">
                  {c.items.map((m, i) => (
                    <Reveal key={m.id} variant="wipe" className={["md:col-span-7", "md:col-span-4 md:col-start-9 md:mt-40", "md:col-span-5 md:col-start-3 md:-mt-20"][i]}>
                      <figure data-hover-host className="mx-auto" style={fitScreen(m)}>
                        <Frame bucket="portfolio" path={m.storage_path} kind={m.kind} poster={m.poster_path} ratio={ratioOf(m)} alt={m.alt ?? ""} play="hover" sound />
                        {m.caption && <figcaption className="mt-3 text-[11px] uppercase tracking-[0.2em] opacity-70">Fig. {c.n}.{i + 1} — {m.caption}</figcaption>}
                      </figure>
                    </Reveal>
                  ))}
                </div>
              ) : (
                <div className="columns-2 gap-3 md:columns-3 md:gap-6 [&>*]:mb-3 md:[&>*]:mb-6">
                  {c.items.map((m, i) => (
                    <Reveal key={m.id} className="break-inside-avoid">
                      <figure data-hover-host className="mx-auto" style={fitScreen(m)}>
                        <Frame bucket="portfolio" path={m.storage_path} kind={m.kind} poster={m.poster_path} ratio={ratioOf(m)} alt={m.alt ?? ""} play="hover" sound />
                        {m.caption && <figcaption className="mt-2 text-[10px] uppercase tracking-[0.2em] opacity-70">Fig. {c.n}.{i + 1} — {m.caption}</figcaption>}
                      </figure>
                    </Reveal>
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      })}

      {/* Transición a la siguiente boda */}
      {next ? (
        <Link href={`/portfolio/${next.slug}`} className="group block bg-black px-5 py-20 text-white md:px-8 md:py-24">
          <div className="mx-auto flex max-w-[1600px] items-end justify-between gap-8">
            <div>
              <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-white/70">Siguiente boda</p>
              <p className="font-serif text-[56px] leading-[0.85] tracking-[-0.03em] transition-colors group-hover:text-wine md:text-[150px]">{next.couple_names ?? next.title}</p>
            </div>
            <span aria-hidden className="font-serif text-[64px] leading-[0.8] transition-transform duration-500 group-hover:translate-x-3 md:text-[120px]">→</span>
          </div>
        </Link>
      ) : (
        <div className="bg-black px-5 py-20 text-white md:px-8">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-end justify-between gap-6">
            <p className="font-serif text-[40px] md:text-[64px]">¿Les gustaría algo así para su boda?</p>
            <Link href="/reservar" className="btn bg-wine text-white hover:bg-white hover:text-black">Consultar fecha</Link>
          </div>
        </div>
      )}
    </article>
  );
}

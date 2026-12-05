import type { Metadata } from "next";
import Link from "next/link";
import { createPublicClient } from "@/lib/supabase/public";
import { Folio, LineTitle } from "@/components/site/Editorial";
import { PortfolioIndex, type IndexProject } from "./PortfolioIndex";

export const revalidate = 300;
export const metadata: Metadata = { title: "Portfolio", description: "El archivo de bodas de Wedding Memories." };

export default async function PortfolioPage({ searchParams }: { searchParams: Promise<{ categoria?: string; para?: string }> }) {
  const { categoria, para } = await searchParams;
  const supabase = createPublicClient();

  const { data: categories } = await supabase.from("portfolio_categories").select("id, slug, name").order("sort_order");
  const active = categories?.find((c) => c.slug === categoria);

  let query = supabase
    .from("portfolio_projects")
    .select("slug, title, couple_names, location, event_date, cover_path, category_id, client_type, client_name, portfolio_media(storage_path, kind, sort_order, poster_path)")
    .order("sort_order")
    .order("published_at", { ascending: false, nullsFirst: false });
  if (active) query = query.eq("category_id", active.id);
  if (para === "planners") query = query.eq("client_type", "planner");
  if (para === "novios") query = query.eq("client_type", "couple");
  const { data } = await query;

  const projects: IndexProject[] = (data ?? []).map((p) => {
    const media = [...((p.portfolio_media ?? []) as { storage_path: string; kind: "photo" | "video"; sort_order: number; poster_path: string | null }[])].sort((a, b) => a.sort_order - b.sort_order);
    const video = media.find((m) => m.kind === "video");
    return {
      slug: p.slug,
      name: p.couple_names ?? p.title,
      meta: [p.client_type === "planner" ? `Para ${p.client_name ?? "wedding planner"}` : null, p.location, p.event_date?.slice(0, 4)].filter(Boolean).join(" · "),
      cover: p.cover_path,
      preview: video?.storage_path ?? null,
      previewKind: video ? "video" : null,
      previewPoster: video?.poster_path ?? p.cover_path ?? null,
    };
  });

  return (
    <div className="min-h-svh bg-black pb-24 text-white">
      <div className="pt-16 md:pt-[76px]"><Folio section="(05) Portfolio" page="p. 24" dark /></div>
      <section className="mx-auto max-w-[1600px] px-5 pt-10 md:px-8">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <LineTitle className="text-[26vw] leading-[0.8] tracking-[-0.04em] md:text-[260px] lg:col-span-9" lines={[<>Archivo<em className="text-wine">.</em></>]} />
          <p className="font-serif text-[22px] italic leading-tight md:text-[26px] lg:col-span-3 lg:col-start-10 lg:mb-5">
            Cada boda, un número. Cada número, una historia contada en vertical.
          </p>
        </div>

        <nav className="mt-14 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-white/20 pt-4" aria-label="Para quién">
          <span className="text-[10px] uppercase tracking-[0.2em] text-white/50">Contenido para</span>
          {[["", "Todos"], ["novios", "Novios"], ["planners", "Wedding planners"]].map(([v, l]) => (
            <Link key={v} href={v ? `/portfolio?para=${v}` : "/portfolio"} className={`inline-flex min-h-11 items-end border-b-2 pb-1 text-[11px] uppercase tracking-[0.2em] md:min-h-0 ${(para ?? "") === v ? "border-wine text-white" : "border-transparent text-white/65 hover:text-white"}`}>{l}</Link>
          ))}
        </nav>
        {categories && categories.length > 0 && (
          <nav className="mt-3 flex flex-wrap gap-x-7 gap-y-3 border-y border-white/20 py-4" aria-label="Categorías">
            <Link href="/portfolio" className={`inline-flex min-h-11 items-end border-b-2 pb-1 text-[11px] md:min-h-0 uppercase tracking-[0.2em] ${!active ? "border-wine text-white" : "border-transparent text-white/65 hover:text-white"}`}>Todo</Link>
            {categories.map((c) => (
              <Link key={c.id} href={`/portfolio?categoria=${c.slug}`} className={`inline-flex min-h-11 items-end border-b-2 pb-1 text-[11px] md:min-h-0 uppercase tracking-[0.2em] ${active?.id === c.id ? "border-wine text-white" : "border-transparent text-white/65 hover:text-white"}`}>{c.name}</Link>
            ))}
          </nav>
        )}

        {projects.length === 0 ? (
          <p className="mt-20 max-w-md font-serif text-[24px] italic text-white/80">Estamos preparando el archivo. Escríbenos y te compartimos ejemplos de nuestro trabajo.</p>
        ) : (
          <PortfolioIndex projects={projects} />
        )}
      </section>
    </div>
  );
}

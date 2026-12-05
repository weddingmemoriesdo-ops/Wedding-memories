"use client";

import Link from "next/link";
import { useState } from "react";
import { Frame } from "@/components/site/Frame";

export type IndexProject = { slug: string; name: string; meta: string; cover: string | null; preview: string | null; previewKind: "photo" | "video" | null; previewPoster?: string | null };

const MOSAIC = [
  { cls: "col-span-2 lg:col-span-7", ratio: "3 / 2" },
  { cls: "lg:col-span-4 lg:col-start-9", ratio: "9 / 16" },
  { cls: "lg:col-span-4 lg:col-start-2", ratio: "4 / 5" },
  { cls: "lg:col-span-3 lg:col-start-7", ratio: "1 / 1" },
  { cls: "lg:col-span-3 lg:col-start-10", ratio: "9 / 16" },
  { cls: "col-span-2 lg:col-span-6 lg:col-start-2", ratio: "16 / 9" },
];

/** Índice editorial con vista previa que cambia al pasar el cursor, y vista mosaico. */
export function PortfolioIndex({ projects }: { projects: IndexProject[] }) {
  const [view, setView] = useState<"index" | "mosaic">("index");
  const [active, setActive] = useState(0);
  const current = projects[active];
  const tab = (v: "index" | "mosaic", label: string) => (
    <button type="button" onClick={() => setView(v)} aria-pressed={view === v}
      className={`min-h-11 border border-white px-4 py-2.5 text-[11px] md:min-h-0 uppercase tracking-[0.2em] transition-colors ${view === v ? "bg-white text-black" : "text-white hover:bg-white/10"}`}>
      {label}
    </button>
  );

  return (
    <>
      <div className="mt-6 flex justify-end gap-1.5" role="group" aria-label="Vista">{tab("index", "Índice")}{tab("mosaic", "Mosaico")}</div>

      {view === "index" ? (
        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <ol className="lg:col-span-7">
            {projects.map((p, i) => (
              <li key={p.slug} className="border-b border-white/20">
                <Link href={`/portfolio/${p.slug}`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)}
                  className={`grid grid-cols-[40px_1fr] items-baseline gap-4 py-5 transition-[padding,color] duration-500 md:grid-cols-[56px_1fr_200px] md:py-6 ${active === i ? "text-white lg:pl-6" : "text-white/55"}`}>
                  <span className="font-serif text-[18px] italic text-wine md:text-[20px]">{String(i + 1).padStart(2, "0")}</span>
                  <span className="font-serif text-[36px] leading-none tracking-[-0.015em] md:text-[62px]">{p.name}</span>
                  <span className="col-start-2 text-[10px] uppercase tracking-[0.2em] text-white/70 md:col-start-auto md:text-right">{p.meta}</span>
                </Link>
                {/* En celular, la portada aparece bajo el nombre */}
                <Link href={`/portfolio/${p.slug}`} className="mb-6 block lg:hidden" tabIndex={-1} aria-hidden>
                  <Frame bucket="portfolio" path={p.cover} ratio="4 / 5" tone="onblack" />
                </Link>
              </li>
            ))}
          </ol>
          <div className="hidden lg:col-span-4 lg:col-start-9 lg:block">
            <div className="sticky top-28">
              <p className="mb-3 flex justify-between text-[10px] uppercase tracking-[0.2em] text-white/70">
                <span>Vista previa</span><span>{String(active + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}</span>
              </p>
              {current && (
                <div key={current.slug} className="wm-fade" data-hover-host>
                  <Frame bucket="portfolio" path={current.preview ?? current.cover} kind={current.preview ? current.previewKind : "photo"} poster={current.preview ? current.previewPoster : null} ratio="4 / 5" tone="onblack" play="auto" alt={current.name} />
                  <p className="mt-4 font-serif text-[26px] italic">{current.name}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-2 items-start gap-3 md:gap-6 lg:grid-cols-12">
          {projects.map((p, i) => {
            const m = MOSAIC[i % MOSAIC.length];
            return (
              <Link key={p.slug} href={`/portfolio/${p.slug}`} className={`group block ${m.cls}`}>
                <div className="wm-zoom"><Frame bucket="portfolio" path={p.cover} ratio={m.ratio} tone={i % 3 === 1 ? "wine" : "onblack"} alt={p.name} /></div>
                <p className="mt-3 flex items-baseline justify-between gap-3">
                  <span className="font-serif text-[22px] transition-colors group-hover:text-wine md:text-[28px]">{p.name}</span>
                  <span className="hidden text-[10px] uppercase tracking-[0.2em] text-white/65 md:inline">{p.meta}</span>
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}

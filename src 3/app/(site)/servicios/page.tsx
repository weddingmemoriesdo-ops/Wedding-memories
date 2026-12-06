import type { Metadata } from "next";
import Link from "next/link";
import { createPublicClient } from "@/lib/supabase/public";
import { Frame } from "@/components/site/Frame";
import { Reveal } from "@/components/site/Reveal";
import { Folio, LineTitle } from "@/components/site/Editorial";

export const revalidate = 300;
export const metadata: Metadata = { title: "Servicios", description: "Contenido digital, branding, invitaciones y experiencias para bodas." };

/* Cada servicio tiene su propia composición y fondo, en este orden. */
const SKINS = [
  { bg: "bg-white", text: "", accent: "text-wine", tone: "black" as const, flip: false },
  { bg: "bg-beige", text: "", accent: "text-wine", tone: "black" as const, flip: true },
  { bg: "bg-wine", text: "text-white", accent: "text-white/70", tone: "black" as const, flip: false },
  { bg: "bg-black", text: "text-white", accent: "text-wine", tone: "wine" as const, flip: true },
];

export default async function ServicesPage() {
  const supabase = createPublicClient();
  const { data: services } = await supabase.from("services").select("slug, name, tagline, hero_media_path, hero_media_kind").order("sort_order");

  return (
    <div>
      <div className="pt-16 md:pt-[76px]"><Folio section="(04) Servicios" page="p. 16" /></div>
      <section className="mx-auto grid max-w-[1600px] gap-10 px-5 pb-20 pt-10 md:px-8 md:pb-28 lg:grid-cols-12 lg:items-end">
        <LineTitle className="text-[28vw] leading-[0.8] tracking-[-0.04em] md:text-[220px] lg:col-span-8"
          lines={["Servi", <span key="c" className="block pl-[18%]">cios<em className="text-wine">.</em></span>]} />
        {services && services.length > 0 && (
          <nav aria-label="Índice de servicios" className="lg:col-span-4 lg:col-start-9">
            {services.map((s, i) => (
              <a key={s.slug} href={`#${s.slug}`} className="wm-row flex items-baseline gap-4 border-t border-black/15 py-3.5">
                <span className="font-serif italic text-wine">0{i + 1}</span><span className="font-serif text-[26px] md:text-[30px]">{s.name}</span>
              </a>
            ))}
          </nav>
        )}
      </section>

      {!services || services.length === 0 ? (
        <p className="mx-auto max-w-[1600px] px-5 pb-24 font-serif text-[24px] italic md:px-8">Estamos actualizando nuestros servicios. Escríbenos y te contamos.</p>
      ) : (
        services.map((s, i) => {
          const k = SKINS[i % SKINS.length];
          return (
            <section key={s.slug} id={s.slug} className={`scroll-mt-20 ${k.bg} ${k.text}`}>
              <div className="mx-auto grid max-w-[1600px] items-center gap-10 px-5 py-20 md:px-8 md:py-28 lg:grid-cols-12">
                <Reveal variant="wipe" className={`lg:col-span-5 ${k.flip ? "lg:order-2 lg:col-start-8" : ""}`}>
                  <div className="wm-zoom"><Frame bucket="services" path={s.hero_media_path} kind={s.hero_media_kind} ratio="4 / 5" tone={k.tone} alt={s.name} note="Video o foto del servicio" /></div>
                </Reveal>
                <div className={`lg:col-span-6 ${k.flip ? "lg:order-1 lg:col-start-1" : "lg:col-start-7"}`}>
                  <span className={`font-serif text-[56px] leading-none md:text-[96px] ${k.accent}`}>0{i + 1}</span>
                  <h2 className="mt-4 text-[52px] leading-[0.9] tracking-[-0.025em] md:text-[104px]">{s.name}</h2>
                  {s.tagline && <p className="mt-8 max-w-xl font-serif text-[22px] leading-snug md:text-[26px]">{s.tagline}</p>}
                  <div className="mt-10 flex flex-wrap gap-3">
                    <Link href={`/servicios/${s.slug}`} className={k.text ? "btn-ghost-light" : "btn-ghost"}>Ver detalles y paquetes</Link>
                    <Link href={`/reservar?servicio=${s.slug}`} className={k.bg === "bg-wine" ? "btn-light" : "btn-primary"}>Solicitar cotización</Link>
                  </div>
                </div>
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}

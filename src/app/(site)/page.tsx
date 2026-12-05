import Link from "next/link";
import { createPublicClient } from "@/lib/supabase/public";
import { getPublicSettings } from "@/lib/settings";
import { Frame } from "@/components/site/Frame";
import { Reveal } from "@/components/site/Reveal";
import { Folio, Kicker, LineTitle, Ticker } from "@/components/site/Editorial";

export const revalidate = 300;

const STEPS = [
  { n: "I", title: "Nos cuentas", body: "Tu fecha, el lugar y lo que imaginas." },
  { n: "II", title: "Conversamos", body: "Una llamada para diseñar tu cobertura." },
  { n: "III", title: "Reservamos", body: "Con la cotización aprobada y el anticipo." },
  { n: "IV", title: "Lo vivimos", body: "Y te lo entregamos en tu galería privada." },
];

const CAPTURE = ["Getting ready", "Ceremony", "Reception", "Behind the scenes", "Wedding trends", "Guest moments", "Wedding recap"];

type Project = { slug: string; title: string; couple_names: string | null; location: string | null; event_date: string | null; cover_path: string | null };

export default async function HomePage() {
  const supabase = createPublicClient();
  const settings = await getPublicSettings();

  const [{ data: services }, { data: projects }, { data: testimonials }] = await Promise.all([
    supabase.from("services").select("slug, name, tagline").order("sort_order"),
    supabase
      .from("portfolio_projects")
      .select("slug, title, couple_names, location, event_date, cover_path")
      .order("is_featured", { ascending: false })
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(6),
    supabase.from("testimonials").select("id, couple_names, quote, portfolio_projects(cover_path)").order("sort_order").limit(1),
  ]);

  const p = (projects ?? []) as Project[];
  const covers = p.map((x) => x.cover_path).filter(Boolean) as string[];
  const testimonial = testimonials?.[0] as { id: string; couple_names: string; quote: string; portfolio_projects: { cover_path: string | null } | null } | undefined;
  const name = (x: Project) => x.couple_names ?? x.title;

  return (
    <>
      {/* (01) PORTADA — collage asimétrico con titular superpuesto */}
      <section className="relative overflow-hidden bg-black text-white">
        <div className="pt-16 md:pt-[76px]"><Folio section="(01) Portada" page="p. 01" dark /></div>
        <div className="relative mx-auto h-[calc(100svh-64px)] min-h-[620px] max-w-[1600px] md:h-[860px]">
          {/* Celular: video vertical a pantalla completa */}
          <div className="wm-wipe absolute inset-0 md:hidden">
            <Frame bucket="site" path={settings.hero_media_path} kind={settings.hero_media_kind} tone="onblack" fill className="h-full" priority note="Video hero 9:16" />
            <div className="absolute inset-0 bg-black/35" />
          </div>
          {/* Escritorio: composición de tres piezas */}
          <div className="wm-wipe absolute left-[47%] top-8 hidden w-[25%] md:block" style={{ animationDelay: "200ms" }}>
            <Frame bucket="site" path={settings.hero_media_path} kind={settings.hero_media_kind} ratio="9 / 16" tone="onblack" priority note="Video hero 9:16" />
          </div>
          <div className="wm-wipe absolute left-[9%] top-[400px] hidden w-[17%] md:block" style={{ animationDelay: "500ms" }}>
            <Frame bucket="portfolio" path={covers[0]} ratio="4 / 5" tone="onblack" note="Foto 4:5 · detalle" />
          </div>
          <div className="wm-wipe absolute right-8 top-[70px] hidden w-[19%] md:block" style={{ animationDelay: "800ms" }}>
            <Frame bucket="portfolio" path={covers[1]} ratio="3 / 2" tone="onblack" note="Foto 3:2 · fiesta" />
          </div>

          <LineTitle
            className="pointer-events-none absolute inset-x-5 bottom-40 z-10 font-serif text-[18.5vw] leading-[0.84] tracking-[-0.035em] md:inset-x-8 md:bottom-auto md:top-[170px] md:text-[min(15vw,228px)]"
            baseDelay={350}
            lines={["Wedding", <span key="m" className="block md:pl-[24%]"><em className="text-wine">&amp;</em> Memories</span>]}
          />
          <p className="wm-fade absolute inset-x-5 bottom-24 z-10 font-serif text-[22px] italic leading-tight md:inset-x-auto md:bottom-auto md:left-8 md:top-[640px] md:w-[300px] md:text-[30px]" style={{ animationDelay: "1.1s" }}>
            A digital home for your wedding memories.
          </p>
          <p className="wm-fade absolute right-8 top-[560px] hidden w-[320px] text-[16px] md:text-[14px] leading-relaxed text-white/80 md:block" style={{ animationDelay: "1.3s" }}>
            Contenido digital vertical, natural y dinámico para bodas en República Dominicana y destination weddings. Para novios y para wedding planners; complementamos a tu fotógrafo y videógrafo.
          </p>
          <div className="wm-fade absolute right-8 top-[680px] hidden gap-3 md:flex" style={{ animationDelay: "1.5s" }}>
            <Link href="/reservar" className="btn bg-wine text-white hover:bg-white hover:text-black">Consultar fecha</Link>
            <Link href="/portfolio" className="btn-ghost-light">Ver portfolio</Link>
          </div>
          <div className="absolute inset-x-5 bottom-6 z-10 flex justify-between text-[10px] uppercase tracking-[0.2em] text-white/70 md:inset-x-8">
            <span className="flex items-center gap-2.5"><span className="wm-pulse inline-block h-2 w-2 bg-wine" />Desliza</span>
            <span className="hidden md:inline">Getting ready · Ceremonia · Recepción · After party</span>
          </div>
        </div>
      </section>

      <Ticker words={CAPTURE} />

      {/* (02) MANIFIESTO */}
      <section className="mx-auto grid max-w-[1600px] gap-6 px-5 py-24 md:px-8 md:py-36 lg:grid-cols-12">
        <div className="lg:col-span-2"><Kicker n="02">Manifiesto</Kicker></div>
        <Reveal className="lg:col-span-10">
          <p className="font-serif text-[40px] leading-[1.02] tracking-[-0.015em] md:text-[76px]">
            No posamos tu boda. La vivimos contigo y la contamos en vertical, <em>mientras sucede</em> — los nervios, las miradas, la gente que quieres.
          </p>
        </Reveal>
        <div className="mt-10 flex gap-5 border-t border-black pt-5 lg:col-span-4 lg:col-start-3 lg:mt-14">
          <span className="font-serif text-[54px] leading-[0.8] text-wine">“</span>
          <p className="text-[16px] md:text-[15px] leading-relaxed">Nuestro trabajo complementa la fotografía y videografía tradicional. Ellos crean las piezas atemporales; nosotras, la historia en tiempo real.</p>
        </div>
        <div className="flex items-end lg:col-span-4 lg:col-start-9"><Link href="/nosotras" className="btn-ghost">Conócenos</Link></div>
      </section>

      {/* (03) DOBLE PÁGINA */}
      <section className="bg-beige">
        <div className="mx-auto grid max-w-[1600px] gap-6 px-5 md:px-8 lg:grid-cols-12">
          <Reveal variant="wipe" className="-mx-5 md:mx-0 lg:col-span-6">
            <Frame bucket="portfolio" path={covers[2] ?? covers[0]} ratio="4 / 5" tone="black" note="Retrato de la pareja a contraluz" />
          </Reveal>
          <div className="flex flex-col py-16 lg:col-span-5 lg:col-start-8 lg:py-24">
            <Kicker n="03">Cómo lo vivimos</Kicker>
            <h2 className="mt-7 text-[52px] leading-[0.9] tracking-[-0.02em] md:text-[92px]">Lo que nadie <em>planeó</em> es lo que más recuerdas.</h2>
            <p className="mt-10 font-serif text-[20px] leading-relaxed md:text-[22px]">
              <span className="float-left pr-3 pt-1.5 font-serif text-[84px] leading-[0.78] text-wine md:text-[96px]">N</span>
              os movemos entre ustedes y sus invitados con discreción. Grabamos en formato vertical, pensando en dónde lo van a ver: en sus manos, a pantalla completa. Al final de la noche ya tienen piezas para compartir.
            </p>
            <div className="mt-auto flex justify-between pt-12 text-[10px] uppercase tracking-[0.2em] text-black/60">
              <span>Fig. 03{p[2] ? ` — ${name(p[2])}` : ""}</span><span>12 / 13</span>
            </div>
          </div>
        </div>
      </section>

      {/* (04) SERVICIOS — índice */}
      {services && services.length > 0 && (
        <section className="bg-black text-white">
          <div className="mx-auto max-w-[1600px] px-5 py-24 md:px-8 md:py-32">
            <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
              <Kicker n="04">Servicios</Kicker>
              <p className="max-w-[420px] font-serif text-[24px] italic leading-tight md:text-right md:text-[28px]">Todo lo que vive alrededor de tu boda, en un mismo lugar.</p>
            </div>
            {services.map((s, i) => (
              <Link key={s.slug} href={`/servicios/${s.slug}`}
                className="wm-row grid grid-cols-[48px_1fr_28px] items-baseline gap-4 border-t border-white/20 py-7 md:grid-cols-[80px_1fr_320px_40px] md:gap-6">
                <span className="font-serif text-[20px] italic text-wine">0{i + 1}</span>
                <span className="font-serif text-[40px] leading-[0.95] tracking-[-0.02em] md:text-[84px]">{s.name}</span>
                <span className="hidden text-[16px] md:text-[14px] leading-relaxed text-white/75 md:block">{s.tagline}</span>
                <span aria-hidden className="text-right text-[24px]">↗</span>
              </Link>
            ))}
            <div className="border-t border-white/20" />
          </div>
        </section>
      )}

      {/* (05) EL ARCHIVO */}
      {p.length > 0 && (
        <section className="mx-auto max-w-[1600px] px-5 py-24 md:px-8 md:py-36">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <h2 className="text-[84px] leading-[0.82] tracking-[-0.03em] md:text-[168px] lg:col-span-8">El <em>archivo</em></h2>
            <div className="lg:col-span-3 lg:col-start-10 lg:text-right">
              <Kicker n="05">Portfolio</Kicker>
              <Link href="/portfolio" className="btn-ghost mt-4">Ver todas las bodas</Link>
            </div>
          </div>
          <div className="mt-16 grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-12">
            {p.slice(0, 4).map((x, i) => {
              const layout = [
                "col-span-2 lg:col-span-7",
                "lg:col-span-4 lg:col-start-9 lg:mt-36",
                "mt-10 lg:col-span-4 lg:col-start-2 lg:mt-24",
                "lg:col-span-6 lg:col-start-7",
              ][i];
              const ratio = ["3 / 2", "9 / 16", "4 / 5", "4 / 5"][i];
              return (
                <Reveal key={x.slug} variant="wipe" className={layout}>
                  <Link href={`/portfolio/${x.slug}`} className="group block">
                    <div className="wm-zoom"><Frame bucket="portfolio" path={x.cover_path} ratio={ratio} alt={name(x)} tone={i % 2 ? "black" : "beige"} /></div>
                    <div className="mt-4 flex items-baseline justify-between gap-4">
                      <h3 className="text-[24px] transition-colors group-hover:text-wine md:text-[40px]">{name(x)}</h3>
                      <span className="hidden text-[11px] uppercase tracking-[0.2em] text-black/65 md:inline">{[x.location, x.event_date?.slice(0, 4)].filter(Boolean).join(" — ")}</span>
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      {/* (06) PROCESO — vino */}
      <section className="bg-wine text-white">
        <div className="mx-auto max-w-[1600px] px-5 py-24 md:px-8 md:py-32">
          <div className="mb-16 flex flex-wrap items-end justify-between gap-8 md:mb-20">
            <h2 className="max-w-[900px] text-[48px] leading-[0.92] tracking-[-0.02em] md:text-[96px]">Del primer mensaje <em>a tu galería privada.</em></h2>
            <Kicker n="06" light>Proceso</Kicker>
          </div>
          <ol className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
            {STEPS.map((s, i) => (
              <li key={s.n}>
                <Reveal delay={i * 120} className="border-l border-white/35 pl-5 pr-6">
                  <span className="text-outline-white block font-serif text-[88px] leading-[0.9] md:text-[120px]">{s.n}</span>
                  <h3 className="mt-6 text-[30px] md:text-[36px]">{s.title}</h3>
                  <p className="mt-3 text-[16px] md:text-[14px] leading-relaxed text-white/85">{s.body}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* (07) EXPERIENCIAS */}
      {testimonial && (
        <section className="mx-auto grid max-w-[1600px] items-center gap-10 px-5 py-24 md:px-8 md:py-36 lg:grid-cols-12">
          <div className="max-w-[260px] lg:col-span-3 lg:max-w-none">
            <Frame bucket="portfolio" path={testimonial.portfolio_projects?.cover_path} ratio="4 / 5" tone="beige" note="Retrato de la pareja" />
          </div>
          <blockquote className="lg:col-span-8 lg:col-start-5">
            <Kicker n="07">Experiencias</Kicker>
            <p className="mt-5 font-serif text-[36px] leading-[1.05] tracking-[-0.01em] md:text-[64px]">“{testimonial.quote}”</p>
            <footer className="mt-8 text-[11px] uppercase tracking-[0.2em]">{testimonial.couple_names}</footer>
          </blockquote>
        </section>
      )}
    </>
  );
}

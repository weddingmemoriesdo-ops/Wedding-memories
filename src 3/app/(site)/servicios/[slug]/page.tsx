import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createPublicClient } from "@/lib/supabase/public";
import { formatMoney } from "@/lib/money";
import { Frame } from "@/components/site/Frame";
import { Reveal } from "@/components/site/Reveal";
import { Folio, Kicker, LeaderList, LineTitle } from "@/components/site/Editorial";

export const revalidate = 300;

async function getService(slug: string) {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("services")
    .select(`id, slug, name, tagline, description, includes, show_prices, hero_media_path, hero_media_kind, sort_order,
      service_packages(id, name, description, includes, hours, price_dop_cents, price_usd_cents, is_featured, sort_order),
      service_faqs(id, question, answer, sort_order),
      service_media(id, storage_path, kind, alt, sort_order)`)
    .eq("slug", slug)
    .maybeSingle();
  if (!data) return null;
  const { data: addons } = await supabase
    .from("service_addons")
    .select("id, name, description, unit, price_dop_cents, price_usd_cents, sort_order")
    .or(`service_id.eq.${data.id},service_id.is.null`)
    .order("sort_order");
  return { ...data, addons: addons ?? [] };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = await getService((await params).slug);
  return s ? { title: s.name, description: s.tagline ?? undefined } : {};
}

const UNIT: Record<string, string> = { flat: "", per_hour: " / h", per_unit: " / u" };
const price = (usd: number | null, dop: number | null) =>
  [usd != null ? formatMoney(usd, "USD") : null, dop != null ? formatMoney(dop, "DOP") : null].filter(Boolean).join(" · ");

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const service = await getService((await params).slug);
  if (!service) notFound();
  const packages = [...(service.service_packages ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const faqs = [...(service.service_faqs ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const media = [...(service.service_media ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const words = service.name.split(" ");
  const last = words.pop();

  return (
    <div>
      <div className="pt-16 md:pt-[76px]"><Folio section={`(04) ${service.name}`} page="p. 18" /></div>

      <section className="mx-auto grid max-w-[1600px] gap-10 px-5 pb-20 pt-10 md:px-8 md:pb-28 lg:grid-cols-12">
        <div className="relative h-[560px] md:h-[760px] lg:col-span-5">
          <Reveal variant="wipe" className="absolute left-0 top-0 w-[70%]">
            <Frame bucket="services" path={service.hero_media_path} kind={service.hero_media_kind} ratio="9 / 16" tone="black" priority alt={service.name} note="Video vertical del servicio" />
          </Reveal>
          <Reveal variant="wipe" delay={250} className="absolute bottom-0 right-0 w-[46%] outline outline-[12px] outline-white">
            <Frame bucket="services" path={media[0]?.storage_path} kind={media[0]?.kind} ratio="4 / 5" tone="beige" note="Detalle" />
          </Reveal>
        </div>
        <div className="lg:col-span-6 lg:col-start-7 lg:pt-6">
          <Link href="/servicios" className="inline-flex min-h-11 items-center text-[11px] uppercase tracking-[0.2em] text-black/65 md:min-h-0">← Servicios</Link>
          <LineTitle className="mt-6 text-[60px] leading-[0.88] tracking-[-0.025em] md:text-[110px]"
            lines={[words.join(" "), <em key="l">{last}</em>].filter((x) => x !== "")} />
          {service.tagline && <p className="mt-8 font-serif text-[22px] leading-snug md:text-[26px]">{service.tagline}</p>}
          {service.description && <p className="mt-6 whitespace-pre-line text-[16px] md:text-[15px] leading-[1.75]">{service.description}</p>}
          {service.includes?.length > 0 && (
            <div className="mt-10"><p className="mb-1 text-[11px] uppercase tracking-[0.2em]">Incluye</p><LeaderList items={service.includes.map((i: string) => ({ label: i }))} /></div>
          )}
          <Link href={`/reservar?servicio=${service.slug}`} className="btn-primary mt-10">Solicitar cotización</Link>
        </div>
      </section>

      {media.length > 1 && (
        <section className="overflow-x-auto bg-black py-16 md:py-20">
          <div className="flex w-max gap-4 px-5 md:px-8">
            {media.slice(1).map((m) => (
              <figure key={m.id} data-hover-host className="w-[62vw] shrink-0 sm:w-[300px]">
                <Frame bucket="services" path={m.storage_path} kind={m.kind} ratio="9 / 16" tone="onblack" alt={m.alt ?? ""} play="hover" />
              </figure>
            ))}
          </div>
        </section>
      )}

      {packages.length > 0 && (
        <section className="mx-auto max-w-[1600px] px-5 py-20 md:px-8 md:py-28">
          <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="text-[48px] md:text-[72px]">Colecciones</h2>
            <p className="text-[11px] uppercase tracking-[0.2em] text-black/65">La fecha se reserva con anticipo · USD o DOP</p>
          </div>
          <div role="table" aria-label="Colecciones">
            {packages.map((p) => (
              <div key={p.id} role="row" className={`grid gap-4 border-t border-black py-7 md:grid-cols-[2fr_1fr_4fr_2fr_auto] md:items-center md:gap-6 ${p.is_featured ? "bg-black px-5 text-white md:px-6" : ""}`}>
                <span role="cell" className="font-serif text-[34px] leading-none md:text-[40px]">
                  {p.name}
                  {p.is_featured && <span className="mt-2 block text-[10px] uppercase tracking-[0.2em] text-wine">Destacada</span>}
                </span>
                <span role="cell" className="text-[11px] uppercase tracking-[0.2em]">{p.hours ? `${p.hours} horas` : ""}</span>
                <div role="cell" className={`text-[16px] md:text-[14px] leading-snug ${p.is_featured ? "text-white/88" : "text-black/75"}`}>
                  {p.description && <p className="mb-2">{p.description}</p>}
                  {p.includes?.length > 0 && (
                    <ul className="space-y-2">
                      {p.includes.map((item: string) => (
                        <li key={item} className="flex gap-2.5"><span aria-hidden className={p.is_featured ? "text-white" : "text-wine"}>—</span><span>{item}</span></li>
                      ))}
                    </ul>
                  )}
                </div>
                <span role="cell" className="font-serif text-[26px]">{service.show_prices ? price(p.price_usd_cents, p.price_dop_cents) || "A cotizar" : "A cotizar"}</span>
                <span role="cell">
                  <Link href={`/reservar?servicio=${service.slug}&paquete=${p.id}`} className={p.is_featured ? "btn bg-wine text-white hover:bg-white hover:text-black" : "btn-ghost"}>Elegir</Link>
                </span>
              </div>
            ))}
            <div className="border-t border-black" />
          </div>
        </section>
      )}

      {(service.addons.length > 0 || faqs.length > 0) && (
        <section className="mx-auto grid max-w-[1600px] gap-14 px-5 pb-24 md:px-8 md:pb-32 lg:grid-cols-12">
          {service.addons.length > 0 && (
            <div className="lg:col-span-4">
              <Kicker>Add-ons</Kicker>
              <div className="mt-3">
                <LeaderList items={service.addons.map((a) => ({
                  label: a.name,
                  value: service.show_prices ? `${price(a.price_usd_cents, a.price_dop_cents)}${UNIT[a.unit] ?? ""}` : null,
                }))} />
              </div>
            </div>
          )}
          {faqs.length > 0 && (
            <div className="lg:col-span-7 lg:col-start-6">
              <Kicker>Preguntas frecuentes</Kicker>
              <div className="mt-3">
                {faqs.map((f, i) => (
                  <details key={f.id} open={i === 0} className="group border-t border-black/20 py-6">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-6 font-serif text-[24px] md:text-[30px]">
                      {f.question}<span aria-hidden className="text-wine transition-transform group-open:rotate-45">+</span>
                    </summary>
                    <p className="mt-4 max-w-2xl whitespace-pre-line text-[16px] md:text-[15px] leading-relaxed text-black/70">{f.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

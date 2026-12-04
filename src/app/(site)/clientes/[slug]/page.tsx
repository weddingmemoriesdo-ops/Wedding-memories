import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/dates";
import { bookingStatusLabel } from "@/lib/labels";
import { formatMoney, type Currency } from "@/lib/money";
import { publicUrl } from "@/lib/media";
import { Countdown } from "@/components/site/Countdown";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mi boda", robots: { index: false } };

const NEXT_STEPS: Record<string, string[]> = {
  quoted: ["Revisar y aprobar la cotización", "Enviar el anticipo para reservar la fecha"],
  pre_reserved: ["Enviar el anticipo antes de que venza la pre-reserva"],
  confirmed: ["Compartir su cronograma del día", "Subir referencias visuales e ideas", "Confirmar contactos de planner y fotógrafo"],
  completed: ["Disfrutar su contenido y compartirlo con su gente"],
};

const DOC_LABEL: Record<string, string> = { contract: "Contrato", quote: "Cotización", invoice: "Factura", briefing: "Briefing", timeline: "Cronograma", reference: "Referencia", other: "Documento" };

export default async function CouplePortalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/acceso");

  // RLS: solo devuelve la pareja si el usuario es miembro (o del equipo) y el portal está habilitado.
  const { data: couple } = await supabase.from("couples").select("*").eq("slug", slug).maybeSingle();
  if (!couple) notFound();

  const [{ data: bookings }, { data: documents }, { data: invitation }] = await Promise.all([
    supabase.from("bookings").select("id, status, currency, services(name), booking_items(description, total_cents)").eq("couple_id", couple.id).not("status", "in", "(cancelled,rejected)").order("event_date"),
    supabase.from("documents").select("id, title, type, storage_path, created_at").eq("couple_id", couple.id).order("created_at", { ascending: false }),
    supabase.from("invitations").select("slug, status").eq("couple_id", couple.id).maybeSingle(),
  ]);

  const docLinks = await Promise.all(
    (documents ?? []).map(async (d) => {
      const { data } = await supabase.storage.from("documents").createSignedUrl(d.storage_path, 60 * 15);
      return { ...d, url: data?.signedUrl ?? null };
    }),
  );

  const booking = bookings?.[0];
  const steps = NEXT_STEPS[booking?.status ?? ""] ?? [];
  const cover = publicUrl("site", couple.cover_image_path);

  return (
    <div className="flex flex-wrap pt-16 md:pt-[76px]">
      {/* Portada personal, fija al hacer scroll en escritorio */}
      <aside className="relative min-h-[70svh] flex-[1_1_560px] bg-black text-white lg:min-h-0">
        <div className="sticky top-[76px] h-[70svh] lg:h-[calc(100svh-76px)]">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <div className="absolute inset-0 bg-white/10" aria-hidden />
          )}
          <div className="absolute inset-0 bg-black/30" />
          <div className="absolute inset-x-5 bottom-8 md:inset-x-9 md:bottom-10">
            <p className="mb-3 text-[10px] uppercase tracking-[0.2em]">{formatDate(couple.wedding_date)}{couple.venue ? ` · ${couple.venue}` : ""}</p>
            <h1 className="text-[56px] leading-[0.86] tracking-[-0.03em] md:text-[110px]">
              <span className="wm-line"><span>{couple.partner_one_name}</span></span>
              <span className="wm-line"><span style={{ animationDelay: "140ms" }}><em className="text-wine">&amp;</em> {couple.partner_two_name}</span></span>
            </h1>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-[999_1_560px] px-5 py-12 md:px-14 md:py-14">
        <p className="font-serif text-[24px] italic md:text-[26px]">Hola, {couple.partner_one_name}.</p>

        {couple.wedding_date && (
          <section className="mt-12 md:mt-16">
            <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-wine">Faltan</p>
            <Countdown date={couple.wedding_date} />
          </section>
        )}

        <section className="mt-12 flex flex-wrap items-center justify-between gap-4 bg-beige px-6 py-5 md:mt-16">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-black/65">Estado de la reserva</p>
            <p className="mt-1 font-serif text-[32px]">{booking ? bookingStatusLabel[booking.status] : "En preparación"}</p>
          </div>
          {booking && (
            <div className="text-right">
              <p className="text-[10px] uppercase tracking-[0.2em] text-black/65">Servicio</p>
              <p className="mt-1 font-serif text-[20px]">{(booking.services as unknown as { name: string } | null)?.name ?? "—"}</p>
            </div>
          )}
        </section>

        <div className="mt-14 grid gap-12 md:grid-cols-2">
          {steps.length > 0 && (
            <section>
              <h2 className="mb-3 font-sans text-[11px] uppercase tracking-[0.2em]">Próximos pasos</h2>
              <ol>
                {steps.map((s, i) => (
                  <li key={s} className="flex items-baseline gap-4 border-t border-black/15 py-3.5">
                    <span className="font-serif italic text-wine">0{i + 1}</span><span className="font-serif text-[22px]">{s}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <section>
            <h2 className="mb-3 font-sans text-[11px] uppercase tracking-[0.2em]">Documentos</h2>
            {docLinks.length ? (
              <ul>
                {docLinks.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-4 border-t border-black/15 py-3.5">
                    <span><span className="block font-serif text-[22px]">{d.title}</span><span className="text-[10px] uppercase tracking-[0.2em] text-black/60">{DOC_LABEL[d.type]}</span></span>
                    {d.url && <a href={d.url} target="_blank" rel="noopener" className="flex min-h-11 items-center text-[11px] uppercase tracking-[0.2em] text-wine">Abrir ↗</a>}
                  </li>
                ))}
              </ul>
            ) : <p className="border-t border-black/15 pt-4 font-serif text-[19px] italic text-black/70">Aquí aparecerán su contrato, cotización y cronograma.</p>}
          </section>
        </div>

        {booking && (
          <section className="mt-14">
            <h2 className="mb-3 font-sans text-[11px] uppercase tracking-[0.2em]">Servicios contratados</h2>
            <ul>
              {(booking.booking_items as { description: string; total_cents: number }[]).map((i) => (
                <li key={i.description} className="flex justify-between gap-4 border-t border-black/15 py-3"><span className="font-serif text-[20px]">{i.description}</span><span className="text-black/65">{formatMoney(i.total_cents, booking.currency as Currency)}</span></li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-16">
          <div className="flex items-baseline justify-between gap-4"><h2 className="text-[44px] md:text-[56px]">Galerías</h2><span className="text-[10px] uppercase tracking-[0.2em] text-black/60">Después de la boda</span></div>
          <p className="mt-4 max-w-lg font-serif text-[19px] italic text-black/70">Su contenido llegará aquí, organizado por momentos y listo para descargar.</p>
        </section>

        {invitation?.status === "published" && (
          <a href={`/invitacion/${invitation.slug}`} className="mt-16 block bg-wine p-8 text-white transition-colors hover:bg-black">
            <p className="text-[10px] uppercase tracking-[0.2em]">Su invitación</p>
            <p className="mt-3 font-serif text-[40px] leading-none">Publicada ↗</p>
          </a>
        )}
      </div>
    </div>
  );
}

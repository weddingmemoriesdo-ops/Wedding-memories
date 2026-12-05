import type { Metadata } from "next";
import Link from "next/link";
import { createPublicClient } from "@/lib/supabase/public";
import { BookingForm, type CatalogService } from "./BookingForm";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "Reservar fecha",
  description: "Solicita cotización y pre-reserva para tu boda con Wedding Memories.",
};

export default async function ReservePage({ searchParams }: { searchParams: Promise<{ servicio?: string; paquete?: string; fecha?: string }> }) {
  const { servicio, paquete, fecha } = await searchParams;
  const initialDate = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : undefined;
  const supabase = createPublicClient();
  const [{ data: services }, { data: addons }] = await Promise.all([
    supabase
      .from("services")
      .select("id, slug, name, tagline, show_prices, service_packages(id, name, hours, price_dop_cents, price_usd_cents, sort_order)")
      .order("sort_order"),
    supabase.from("service_addons").select("id, service_id, name, description, unit, price_dop_cents, price_usd_cents").order("sort_order"),
  ]);

  const catalog: CatalogService[] = (services ?? []).map((s) => ({
    id: s.id,
    slug: s.slug,
    name: s.name,
    tagline: s.tagline,
    showPrices: s.show_prices,
    packages: [...(s.service_packages ?? [])].sort((a, b) => a.sort_order - b.sort_order),
    addons: (addons ?? []).filter((a) => a.service_id === s.id || a.service_id === null),
  }));

  const initialService = catalog.find((s) => s.slug === servicio);
  const initialPackage = initialService?.packages.find((p) => p.id === paquete);

  return (
    <div className="mx-auto max-w-[1100px] px-5 pb-10 pt-32 md:px-10 md:pt-44">
      <p className="label mb-6">Solicitud y pre-reserva</p>
      <h1 className="display max-w-[16ch] text-[48px] md:text-[88px]">
        Cuéntanos de <em>tu boda</em>
      </h1>
      <p className="mt-6 max-w-xl text-[16px] leading-relaxed text-black/65">
        Toma unos 3 minutos. Enviar la solicitud no reserva la fecha: la confirmamos juntos después de revisar
        disponibilidad, aprobar la cotización y recibir el anticipo.{" "}
        <Link href="/disponibilidad" className="text-wine underline underline-offset-4">Ver fechas disponibles</Link>
      </p>
      <BookingForm
        catalog={catalog}
        initialServiceId={initialService?.id}
        initialPackageId={initialPackage?.id}
        initialDate={initialDate}
        turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || null}
      />
    </div>
  );
}

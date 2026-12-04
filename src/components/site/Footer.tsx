import Link from "next/link";
import { getPublicSettings, whatsappLink } from "@/lib/settings";

export async function Footer() {
  const s = await getPublicSettings();
  const wa = whatsappLink(s.contact_whatsapp, "Hola Wedding Memories, quisiera información para mi boda.");
  const col = "min-w-0 space-y-1.5 text-[16px] leading-loose [overflow-wrap:anywhere] md:text-[14px]";
  const head = "mb-3 text-[11px] uppercase tracking-[0.2em] text-white/60";

  return (
    <footer className="overflow-hidden bg-black pb-16 text-white lg:pb-0">
      <div className="mx-auto max-w-[1600px] px-5 pt-24 md:px-8 md:pt-32">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <h2 className="font-serif text-[52px] leading-[0.92] tracking-[-0.02em] md:text-[110px] lg:col-span-7">
            ¿Ya tienen fecha? <em className="text-wine">Hablemos.</em>
          </h2>
          <div className="flex flex-col items-start gap-3 lg:col-span-4 lg:col-start-9">
            <Link href="/disponibilidad" className="btn bg-wine text-white hover:bg-white hover:text-black">Consultar disponibilidad</Link>
            <Link href="/agendar" className="btn-ghost-light">Agendar una llamada</Link>
          </div>
        </div>
        <div className="mt-24 grid grid-cols-2 gap-8 border-t border-white/20 pt-8 md:grid-cols-4">
          <div className={col}>
            <p className={head}>Explorar</p>
            <Link className="flex min-h-11 items-center hover:text-wine md:block md:min-h-0" href="/portfolio">Portfolio</Link>
            <Link className="flex min-h-11 items-center hover:text-wine md:block md:min-h-0" href="/servicios">Servicios</Link>
            <Link className="flex min-h-11 items-center hover:text-wine md:block md:min-h-0" href="/disponibilidad">Disponibilidad</Link>
            <Link className="flex min-h-11 items-center hover:text-wine md:block md:min-h-0" href="/nosotras">Nosotras</Link>
          </div>
          <div className={col}>
            <p className={head}>Clientes</p>
            <Link className="flex min-h-11 items-center hover:text-wine md:block md:min-h-0" href="/acceso">Mi portal</Link>
            <Link className="flex min-h-11 items-center hover:text-wine md:block md:min-h-0" href="/reservar">Reservar fecha</Link>
          </div>
          <div className={col}>
            <p className={head}>Contacto</p>
            {s.contact_email && <a className="flex min-h-11 items-center hover:text-wine md:block md:min-h-0" href={`mailto:${s.contact_email}`}>{s.contact_email}</a>}
            {wa && <a className="flex min-h-11 items-center hover:text-wine md:block md:min-h-0" href={wa} target="_blank" rel="noopener">WhatsApp</a>}
            <Link className="flex min-h-11 items-center hover:text-wine md:block md:min-h-0" href="/agendar">Agendar llamada</Link>
          </div>
          <div className={col}>
            <p className={head}>Redes</p>
            {s.instagram_url && <a className="flex min-h-11 items-center hover:text-wine md:block md:min-h-0" href={s.instagram_url} target="_blank" rel="noopener">Instagram</a>}
            {s.tiktok_url && <a className="flex min-h-11 items-center hover:text-wine md:block md:min-h-0" href={s.tiktok_url} target="_blank" rel="noopener">TikTok</a>}
          </div>
        </div>
        <p className="mt-16 flex justify-between text-[10px] uppercase tracking-[0.2em] text-white/60">
          <span>© {new Date().getFullYear()} Wedding Memories</span><span>República Dominicana · Destination</span>
        </p>
        <p aria-hidden className="-mb-[0.18em] mt-10 whitespace-nowrap font-serif text-[19vw] leading-[0.85] tracking-[-0.04em] lg:text-[236px]">
          Wedding <em className="text-wine">Memories</em>
        </p>
      </div>
    </footer>
  );
}

import type { Metadata } from "next";
import { getPublicSettings, whatsappLink } from "@/lib/settings";
import { CalEmbed } from "./CalEmbed";

export const metadata: Metadata = { title: "Agendar llamada", description: "Agenda una llamada con Wedding Memories." };

export default async function SchedulePage({ searchParams }: {
  searchParams: Promise<{ nombre?: string; email?: string; solicitud?: string }>;
}) {
  const sp = await searchParams;
  const settings = await getPublicSettings();
  const wa = whatsappLink(settings.contact_whatsapp, "Hola, quisiera agendar una llamada para mi boda.");

  return (
    <div className="mx-auto max-w-[1440px] px-5 pt-36 md:px-10 md:pt-48">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="label mb-6">Agendar</p>
          <h1 className="display text-[48px] md:text-[80px]">Conversemos <em>de tu boda</em></h1>
          <p className="mt-8 text-[17px] leading-relaxed text-black/65">
            Elige el día y la hora que les funcione. Recibirán la confirmación y un recordatorio por email, con el enlace
            de la videollamada.
          </p>
          {(settings.contact_email || wa) && (
            <div className="mt-10 space-y-2 text-[16px] md:text-[15px]">
              <p className="label">¿Prefieren escribirnos?</p>
              {wa && <a href={wa} target="_blank" rel="noopener" className="link-underline block w-fit py-2.5 md:py-0">WhatsApp</a>}
              {settings.contact_email && <a href={`mailto:${settings.contact_email}`} className="link-underline block w-fit break-all py-2.5 md:py-0">{settings.contact_email}</a>}
            </div>
          )}
        </div>
        <div className="min-h-[640px] lg:col-span-8">
          {settings.calcom_link ? (
            <CalEmbed calLink={settings.calcom_link} name={sp.nombre} email={sp.email} inquiryToken={sp.solicitud} />
          ) : (
            <div className="flex h-full min-h-[400px] items-center justify-center border border-dashed border-black/25 p-10 text-center text-black/65">
              La agenda en línea aún no está conectada. Escríbenos por WhatsApp o email y coordinamos la llamada.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

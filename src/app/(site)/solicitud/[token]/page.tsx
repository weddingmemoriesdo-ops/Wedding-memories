import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatDate } from "@/lib/dates";
import { publicInquiryStatus } from "@/lib/labels";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tu solicitud", robots: { index: false } };

export default async function InquiryStatusPage({ params, searchParams }: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ nueva?: string }>;
}) {
  const { token } = await params;
  const { nueva } = await searchParams;
  if (!/^[a-f0-9]{48}$/.test(token)) notFound();

  // El token (48 hex, aleatorio) es la credencial; solo se muestran datos mínimos.
  const admin = createAdminClient();
  const { data: inquiry } = await admin
    .from("inquiries")
    .select("partner_one_name, partner_two_name, email, wedding_date, status, wants_call, created_at, services(name)")
    .eq("public_token", token)
    .maybeSingle();
  if (!inquiry) notFound();

  const status = publicInquiryStatus[inquiry.status] ?? publicInquiryStatus.new;
  const service = (inquiry.services as unknown as { name: string } | null)?.name;
  const agendaHref = `/agendar?nombre=${encodeURIComponent(`${inquiry.partner_one_name} & ${inquiry.partner_two_name}`)}&email=${encodeURIComponent(inquiry.email)}&solicitud=${token}`;

  return (
    <div className="mx-auto max-w-[900px] px-5 pt-36 md:px-10 md:pt-48">
      <p className="label mb-6">{nueva ? "Solicitud enviada" : "Estado de tu solicitud"}</p>
      <h1 className="display text-[48px] md:text-[88px]">
        {nueva ? <>Gracias, <em>{inquiry.partner_one_name} & {inquiry.partner_two_name}</em></> : status.title}
      </h1>
      <p className="mt-8 max-w-xl text-[18px] leading-relaxed text-black/65">
        {nueva
          ? `Recibimos su solicitud y les enviamos una confirmación a ${inquiry.email}. Guarden este enlace para consultar el estado cuando quieran.`
          : status.body}
      </p>

      <dl className="mt-16 grid gap-8 border-y border-black/15 py-10 sm:grid-cols-3">
        <div><dt className="label">Fecha</dt><dd className="mt-2 font-serif text-[24px]">{formatDate(inquiry.wedding_date, "short")}</dd></div>
        <div><dt className="label">Servicio</dt><dd className="mt-2 font-serif text-[24px]">{service ?? "Por definir"}</dd></div>
        <div><dt className="label">Estado</dt><dd className="mt-2 font-serif text-[24px]">{status.title}</dd></div>
      </dl>

      <p className="mt-8 text-[16px] md:text-[14px] text-black/65">
        Enviar la solicitud no reserva la fecha. La reserva se confirma después de nuestra revisión, la cotización y el anticipo.
      </p>

      <div className="mt-14 flex flex-wrap gap-4">
        {["new", "contacted"].includes(inquiry.status) && (
          <Link href={agendaHref} className="btn-primary">Agendar llamada ahora</Link>
        )}
        <Link href="/portfolio" className="btn-ghost">Ver portfolio</Link>
      </div>
    </div>
  );
}

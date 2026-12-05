import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/dates";
import { inquiryStatusLabel } from "@/lib/labels";
import { whatsappLink } from "@/lib/settings";
import { Card, PageHeader, StatusBadge } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Flash } from "@/components/ui/Flash";
import { addLeadNote, assignLead, convertLeadToBooking, updateLeadStatus } from "../actions";

const EVENT_LABEL: Record<string, string> = { wedding: "Boda", destination: "Destination wedding", civil: "Boda civil", engagement: "Compromiso", other: "Otro" };

export default async function LeadPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { supabase } = await requireStaff();
  const { id } = await params;
  const sp = await searchParams;

  const [{ data: lead }, { data: events }, { data: team }, { data: meetings }, { data: booking }] = await Promise.all([
    supabase.from("inquiries").select("*, services(name), service_packages(name)").eq("id", id).maybeSingle(),
    supabase.from("inquiry_events").select("id, kind, body, created_at, profiles(full_name, email)").eq("inquiry_id", id).order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, full_name, email").in("role", ["owner", "admin", "editor"]),
    supabase.from("meetings").select("id, start_at, status, meeting_url").eq("inquiry_id", id).order("start_at"),
    supabase.from("bookings").select("id, status").eq("inquiry_id", id).maybeSingle(),
  ]);
  if (!lead) notFound();

  const { data: addons } = lead.addon_ids?.length
    ? await supabase.from("service_addons").select("name").in("id", lead.addon_ids)
    : { data: [] as { name: string }[] };

  const couple = `${lead.partner_one_name} & ${lead.partner_two_name}`;
  const wa = whatsappLink(lead.whatsapp, `Hola ${lead.partner_one_name}, te escribimos de Wedding Memories por su boda del ${formatDate(lead.wedding_date)}.`);

  const rows: [string, React.ReactNode][] = [
    ["Fecha", formatDate(lead.wedding_date)],
    ["Evento", EVENT_LABEL[lead.event_type] ?? lead.event_type],
    ["Lugar", [lead.venue, lead.city, lead.country].filter(Boolean).join(", ") || "—"],
    ["Cobertura", lead.coverage_start || lead.coverage_end ? `${lead.coverage_start?.slice(0, 5) ?? "?"} – ${lead.coverage_end?.slice(0, 5) ?? "?"}` : "—"],
    ["Horas estimadas", lead.estimated_hours ?? "—"],
    ["Servicio", (lead.services as { name: string } | null)?.name ?? "—"],
    ["Paquete", (lead.service_packages as { name: string } | null)?.name ?? "—"],
    ["Add-ons", addons?.map((a) => a.name).join(", ") || "—"],
    ["Presupuesto", lead.budget_range ? `${lead.budget_range} ${lead.preferred_currency}` : "—"],
    ["Moneda", lead.preferred_currency],
    ["Quiere llamada", lead.wants_call ? "Sí" : "No"],
    ["Recibida", formatDateTime(lead.created_at)],
  ];

  return (
    <>
      <PageHeader
        title={couple}
        description={`${lead.email} · ${lead.whatsapp}`}
        action={<div className="flex items-center gap-3"><StatusBadge status={lead.status} kind="inquiry" /><Link href="/admin/leads" className="text-[16px] md:text-[13px] text-black/65">← Leads</Link></div>}
      />
      <Flash ok={sp.ok} error={sp.error} />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title="Detalles">
            <dl className="grid gap-x-8 gap-y-3 text-[16px] md:text-[14px] sm:grid-cols-2">
              {rows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-black/5 pb-2"><dt className="text-black/65">{k}</dt><dd className="text-right">{v}</dd></div>
              ))}
            </dl>
            {lead.message && <p className="mt-5 whitespace-pre-line bg-beige/60 p-4 text-[16px] md:text-[14px]">{lead.message}</p>}
          </Card>

          <Card title="Seguimiento">
            <form action={addLeadNote} className="mb-5 space-y-2">
              <input type="hidden" name="id" value={lead.id} />
              <textarea name="body" rows={2} required placeholder="Nota interna, resumen de llamada…" className="field" />
              <div className="flex items-center gap-4">
                <select name="kind" className="field w-auto py-2"><option value="note">Nota</option><option value="call">Llamada</option></select>
                <SubmitButton variant="ghost">Agregar</SubmitButton>
              </div>
            </form>
            <ol className="space-y-3 text-[16px] md:text-[14px]">
              {events?.map((e) => {
                const author = e.profiles as unknown as { full_name: string | null; email: string } | null;
                return (
                  <li key={e.id} className="border-l-2 border-black/20 pl-3">
                    <p className="whitespace-pre-line">{e.body}</p>
                    <p className="text-[16px] md:text-[12px] text-black/65">{formatDateTime(e.created_at)}{author ? ` · ${author.full_name ?? author.email}` : ""}</p>
                  </li>
                );
              })}
              {!events?.length && <li className="text-black/65">Sin actividad todavía.</li>}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Acciones">
            <div className="space-y-3">
              {booking ? (
                <Link href={`/admin/reservas/${booking.id}`} className="btn-primary w-full px-5 py-2.5">Abrir reserva</Link>
              ) : (
                <form action={convertLeadToBooking}>
                  <input type="hidden" name="id" value={lead.id} />
                  <SubmitButton className="w-full">Convertir en reserva</SubmitButton>
                  <p className="mt-2 text-[16px] md:text-[12px] text-black/65">Crea el cliente y una reserva en revisión. No bloquea la fecha.</p>
                </form>
              )}
              {wa && <a href={wa} target="_blank" rel="noopener" className="btn-ghost w-full px-5 py-2.5">Escribir por WhatsApp</a>}
              <a href={`mailto:${lead.email}`} className="btn-ghost w-full px-5 py-2.5">Enviar email</a>
            </div>
          </Card>

          <Card title="Estado">
            <form action={updateLeadStatus} className="flex gap-2">
              <input type="hidden" name="id" value={lead.id} />
              <select name="status" defaultValue={lead.status} className="field py-2">
                {Object.entries(inquiryStatusLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <SubmitButton variant="ghost">Guardar</SubmitButton>
            </form>
            <form action={assignLead} className="mt-3 flex gap-2">
              <input type="hidden" name="id" value={lead.id} />
              <select name="assigned_to" defaultValue={lead.assigned_to ?? ""} className="field py-2">
                <option value="">Sin asignar</option>
                {team?.map((t) => <option key={t.id} value={t.id}>{t.full_name ?? t.email}</option>)}
              </select>
              <SubmitButton variant="ghost">Asignar</SubmitButton>
            </form>
          </Card>

          <Card title="Llamadas">
            {meetings?.length ? (
              <ul className="space-y-2 text-[16px] md:text-[14px]">
                {meetings.map((m) => (
                  <li key={m.id}>{formatDateTime(m.start_at)} · {m.status}{m.meeting_url && <> · <a className="underline" href={m.meeting_url} target="_blank" rel="noopener">enlace</a></>}</li>
                ))}
              </ul>
            ) : <p className="text-[16px] md:text-[14px] text-black/65">Sin llamadas agendadas.</p>}
            <p className="mt-3 break-all text-[16px] md:text-[12px] text-black/65">
              Enlace de estado para la pareja: /solicitud/{lead.public_token}
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}

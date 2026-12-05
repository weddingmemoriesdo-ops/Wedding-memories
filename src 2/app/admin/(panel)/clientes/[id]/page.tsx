import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { Card, Checkbox, PageHeader, StatusBadge } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Flash } from "@/components/ui/Flash";
import { CoupleFields } from "../CoupleForm";
import { inviteCoupleToPortal, updateCouple } from "../actions";

export default async function CouplePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { supabase } = await requireStaff();
  const { id } = await params;
  const sp = await searchParams;
  const [{ data: c }, { data: bookings }, { data: inquiries }, { data: members }] = await Promise.all([
    supabase.from("couples").select("*").eq("id", id).maybeSingle(),
    supabase.from("bookings").select("id, event_date, status, services(name)").eq("couple_id", id).order("event_date"),
    supabase.from("inquiries").select("id, created_at, status").eq("couple_id", id).order("created_at"),
    supabase.from("couple_members").select("user_id, member_role, profiles:user_id(email)").eq("couple_id", id),
  ]);
  if (!c) notFound();

  return (
    <>
      <PageHeader title={`${c.partner_one_name} & ${c.partner_two_name}`} description={formatDate(c.wedding_date)} action={<Link href="/admin/clientes" className="text-[16px] md:text-[13px] text-black/65">← Clientes</Link>} />
      <Flash ok={sp.ok} error={sp.error} />
      <div className="grid gap-6 xl:grid-cols-3">
        <form action={updateCouple} className="space-y-6 xl:col-span-2">
          <input type="hidden" name="id" value={c.id} />
          <Card title="Información">
            <CoupleFields c={c} />
          </Card>
          <Card title="Portal privado">
            <Checkbox label="Portal habilitado" name="portal_enabled" defaultChecked={c.portal_enabled} />
            <p className="mt-2 text-[16px] md:text-[13px] text-black/65">
              El portal completo (documentos, galerías e invitación) llega en la Fase 2. Mientras esté desactivado, la pareja no ve nada aunque tenga cuenta.
            </p>
          </Card>
          <SubmitButton>Guardar cambios</SubmitButton>
        </form>
        <div className="space-y-6">
          <Card title="Acceso al portal">
            {members?.length ? (
              <ul className="mb-4 space-y-1 text-[16px] md:text-[14px]">
                {members.map((m) => <li key={m.user_id}>{(m.profiles as unknown as { email: string } | null)?.email} <span className="text-black/65">· {m.member_role}</span></li>)}
              </ul>
            ) : <p className="mb-4 text-[16px] md:text-[14px] text-black/65">Nadie tiene acceso todavía.</p>}
            <form action={inviteCoupleToPortal} className="flex gap-2">
              <input type="hidden" name="id" value={c.id} />
              <input name="email" type="email" defaultValue={c.email} required className="field py-2" />
              <SubmitButton variant="ghost">Enviar acceso</SubmitButton>
            </form>
            <p className="mt-2 text-[16px] md:text-[12px] text-black/65">Envía un enlace de acceso sin contraseña y habilita el portal.</p>
          </Card>
          <Card title="Reservas">
            {bookings?.length ? (
              <ul className="space-y-2 text-[16px] md:text-[14px]">
                {bookings.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-2">
                    <Link href={`/admin/reservas/${b.id}`} className="underline-offset-4 hover:underline">
                      {formatDate(b.event_date, "short")} · {(b.services as unknown as { name: string } | null)?.name ?? "Servicio"}
                    </Link>
                    <StatusBadge status={b.status} kind="booking" />
                  </li>
                ))}
              </ul>
            ) : <p className="text-[16px] md:text-[14px] text-black/65">Sin reservas.</p>}
          </Card>
          <Card title="Historial">
            <ul className="space-y-1 text-[16px] md:text-[13px] text-black/65">
              <li>Cliente creado: {formatDate(c.created_at.slice(0, 10), "short")}</li>
              {inquiries?.map((i) => <li key={i.id}><Link className="underline" href={`/admin/leads/${i.id}`}>Solicitud del {formatDate(i.created_at.slice(0, 10), "short")}</Link></li>)}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}

import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { formatDate, formatDateTime, todayISO } from "@/lib/dates";
import { Card, Empty, PageHeader, StatusBadge } from "@/components/admin/ui";
import { Flash } from "@/components/ui/Flash";

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { supabase } = await requireStaff();
  const sp = await searchParams;
  const today = todayISO();
  const count = { count: "exact" as const, head: true };

  const [clients, newLeads, upcoming, confirmed, invitations, pendingDelivery, leads, weddings, meetings, marked] = await Promise.all([
    supabase.from("couples").select("id", count),
    supabase.from("inquiries").select("id", count).eq("status", "new"),
    supabase.from("bookings").select("id", count).in("status", ["confirmed", "pre_reserved"]).gte("event_date", today),
    supabase.from("bookings").select("id", count).eq("status", "confirmed"),
    supabase.from("invitations").select("id", count).eq("status", "published"),
    supabase.from("bookings").select("id", count).eq("status", "confirmed").lt("event_date", today),
    supabase.from("inquiries").select("id, partner_one_name, partner_two_name, wedding_date, status, created_at").order("created_at", { ascending: false }).limit(6),
    supabase.from("bookings").select("id, event_date, status, couples(partner_one_name, partner_two_name, venue, city), services(name)").in("status", ["confirmed", "pre_reserved"]).gte("event_date", today).order("event_date").limit(6),
    supabase.from("meetings").select("id, start_at, attendee_name, attendee_email, meeting_url").eq("status", "scheduled").gte("start_at", new Date().toISOString()).order("start_at").limit(5),
    // Bodas cerradas por fuera del sistema y marcadas a mano en el Calendario como "Boda reservada".
    supabase.from("blocked_dates").select("date, reason").eq("kind", "booked").gte("date", today).order("date"),
  ]);

  type UpcomingRow =
    | { key: string; date: string; href: string; title: string; place: string; status: string | null };
  const bookedDays = new Set((weddings.data ?? []).map((b) => b.event_date));
  const upcomingRows: UpcomingRow[] = [
    ...(weddings.data ?? []).map((b) => {
      const c = b.couples as unknown as { partner_one_name: string; partner_two_name: string; venue: string | null; city: string | null } | null;
      return {
        key: `b-${b.id}`,
        date: b.event_date,
        href: `/admin/reservas/${b.id}`,
        title: `${c?.partner_one_name ?? ""} & ${c?.partner_two_name ?? ""}`,
        place: [c?.venue, c?.city].filter(Boolean).join(", "),
        status: b.status as string,
      };
    }),
    ...(marked.data ?? [])
      .filter((d) => !bookedDays.has(d.date))
      .map((d) => ({
        key: `d-${d.date}`,
        date: d.date as string,
        href: `/admin/calendario?mes=${String(d.date).slice(0, 7)}`,
        title: d.reason || "Boda reservada",
        place: "Marcada en el Calendario",
        status: null,
      })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 8);
  const upcomingCount = (upcoming.count ?? 0) + (marked.data ?? []).filter((d) => !bookedDays.has(d.date)).length;

  const stats = [
    { label: "Solicitudes nuevas", value: newLeads.count, href: "/admin/leads?estado=new" },
    { label: "Próximas bodas", value: upcomingCount, href: "/admin/reservas?vista=proximas" },
    { label: "Reservas confirmadas", value: confirmed.count, href: "/admin/reservas?estado=confirmed" },
    { label: "Clientes", value: clients.count, href: "/admin/clientes" },
    { label: "Contenido por entregar", value: pendingDelivery.count, href: "/admin/reservas?estado=confirmed&vista=pasadas" },
    { label: "Invitaciones activas", value: invitations.count, href: null },
  ];

  return (
    <>
      <PageHeader title="Overview" description={formatDate(today)} />
      <Flash error={sp.error} />
      <div className="grid grid-cols-2 border-b border-black/10 md:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) => {
          const inner = (
            <>
              <p className="font-serif text-[56px] leading-none">{s.value ?? 0}</p>
              <p className="mt-2 text-[10px] uppercase tracking-[0.2em] text-black/65">{s.label}</p>
            </>
          );
          return s.href ? (
            <Link key={s.label} href={s.href} className="border-l border-black/10 px-6 py-5 first:border-l-0 hover:text-wine">{inner}</Link>
          ) : (
            <div key={s.label} className="border-l border-black/10 px-6 py-5">{inner}</div>
          );
        })}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-3">
        <Card title="Últimas solicitudes" action={<Link href="/admin/leads" className="text-[16px] md:text-[13px] text-black/65 hover:text-black">Ver todas</Link>}>
          {leads.data?.length ? (
            <ul className="divide-y divide-black/5">
              {leads.data.map((l) => (
                <li key={l.id}>
                  <Link href={`/admin/leads/${l.id}`} className="flex items-center justify-between gap-3 py-3 hover:opacity-70">
                    <span>
                      <span className="block text-[16px] md:text-[14px]">{l.partner_one_name} & {l.partner_two_name}</span>
                      <span className="text-[12px] text-black/65">{formatDate(l.wedding_date, "short")}</span>
                    </span>
                    <StatusBadge status={l.status} kind="inquiry" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty>Aún no hay solicitudes.</Empty>}
        </Card>

        <Card title="Próximas bodas" action={<Link href="/admin/calendario" className="text-[16px] md:text-[13px] text-black/65 hover:text-black">Calendario</Link>}>
          {upcomingRows.length ? (
            <ul className="divide-y divide-black/5">
              {upcomingRows.map((r) => (
                <li key={r.key}>
                  <Link href={r.href} className="flex items-center justify-between gap-3 py-3 hover:opacity-70">
                    <span>
                      <span className="block text-[16px] md:text-[14px]">{r.title}</span>
                      <span className="text-[12px] text-black/65">{formatDate(r.date, "short")}{r.place ? ` · ${r.place}` : ""}</span>
                    </span>
                    {r.status ? (
                      <StatusBadge status={r.status} kind="booking" />
                    ) : (
                      <span className="text-[11px] uppercase tracking-[0.15em] text-wine">Reservada</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty>No hay bodas próximas. Márcalas en el Calendario como “Boda reservada”.</Empty>}
        </Card>

        <Card title="Llamadas agendadas">
          {meetings.data?.length ? (
            <ul className="divide-y divide-black/5">
              {meetings.data.map((m) => (
                <li key={m.id} className="py-3 text-[16px] md:text-[14px]">
                  <span className="block">{m.attendee_name ?? m.attendee_email}</span>
                  <span className="text-[12px] text-black/65">{formatDateTime(m.start_at)}</span>
                  {m.meeting_url && <a href={m.meeting_url} target="_blank" rel="noopener" className="ml-2 text-[12px] underline">Unirse</a>}
                </li>
              ))}
            </ul>
          ) : <Empty>Sin llamadas próximas. Llegan solas desde Cal.com.</Empty>}
        </Card>
      </div>
    </>
  );
}

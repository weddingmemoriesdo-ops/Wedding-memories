import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { formatDate, todayISO } from "@/lib/dates";
import { bookingStatusLabel } from "@/lib/labels";
import { formatMoney, type Currency } from "@/lib/money";
import { Empty, PageHeader, RowLink, StatusBadge, Table } from "@/components/admin/ui";

export const metadata = { title: "Reservas" };

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ estado?: string; vista?: string }> }) {
  const { supabase } = await requireStaff();
  const { estado, vista } = await searchParams;
  const today = todayISO();

  let query = supabase
    .from("bookings")
    .select("id, event_date, status, currency, hold_expires_at, couples(partner_one_name, partner_two_name, city), services(name)")
    .order("event_date", { ascending: vista !== "pasadas" })
    .limit(300);
  if (estado && bookingStatusLabel[estado]) query = query.eq("status", estado);
  if (vista === "proximas") query = query.gte("event_date", today).in("status", ["pre_reserved", "confirmed"]);
  if (vista === "pasadas") query = query.lt("event_date", today);
  const { data: bookings } = await query;

  const ids = (bookings ?? []).map((b) => b.id);
  const { data: balances } = ids.length ? await supabase.from("booking_balances").select("*").in("booking_id", ids) : { data: [] };
  const bal = new Map<string, { total_cents: number; paid_cents: number }>((balances ?? []).map((b: { booking_id: string; total_cents: number; paid_cents: number }) => [b.booking_id, b]));

  return (
    <>
      <PageHeader title="Reservas" description="Una solicitud se vuelve reserva aquí. Solo «Confirmada» (con anticipo) bloquea la fecha." />
      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/admin/reservas" className={`inline-flex min-h-11 items-center px-3 py-1.5 md:min-h-0 text-[16px] md:text-[13px] ${!estado && !vista ? "bg-black text-white" : "bg-beige"}`}>Todas</Link>
        <Link href="/admin/reservas?vista=proximas" className={`inline-flex min-h-11 items-center px-3 py-1.5 md:min-h-0 text-[16px] md:text-[13px] ${vista === "proximas" ? "bg-black text-white" : "bg-beige"}`}>Próximas</Link>
        {Object.entries(bookingStatusLabel).map(([k, v]) => (
          <Link key={k} href={`/admin/reservas?estado=${k}`} className={`inline-flex min-h-11 items-center px-3 py-1.5 md:min-h-0 text-[16px] md:text-[13px] ${estado === k && !vista ? "bg-black text-white" : "bg-beige"}`}>{v}</Link>
        ))}
      </div>
      {bookings?.length ? (
        <Table head={["Fecha", "Pareja", "Servicio", "Total", "Saldo", "Estado"]}>
          {bookings.map((b) => {
            const c = b.couples as unknown as { partner_one_name: string; partner_two_name: string; city: string | null } | null;
            const x = bal.get(b.id);
            const cur = b.currency as Currency;
            return (
              <tr key={b.id}>
                <td className="px-4 py-3 whitespace-nowrap">{formatDate(b.event_date, "short")}</td>
                <td className="px-4 py-3"><RowLink href={`/admin/reservas/${b.id}`}>{c?.partner_one_name} & {c?.partner_two_name}</RowLink><span className="block text-[12px] text-black/65">{c?.city}</span></td>
                <td className="px-4 py-3">{(b.services as unknown as { name: string } | null)?.name ?? "—"}</td>
                <td className="px-4 py-3">{x ? formatMoney(x.total_cents, cur) : "—"}</td>
                <td className="px-4 py-3">{x ? formatMoney(x.total_cents - x.paid_cents, cur) : "—"}</td>
                <td className="px-4 py-3"><StatusBadge status={b.status} kind="booking" /></td>
              </tr>
            );
          })}
        </Table>
      ) : <Empty>No hay reservas con este filtro. Se crean desde un lead con «Convertir en reserva».</Empty>}
    </>
  );
}

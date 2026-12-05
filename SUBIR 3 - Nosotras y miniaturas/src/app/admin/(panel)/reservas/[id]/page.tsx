import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { formatDate, formatDateTime, todayISO } from "@/lib/dates";
import { bookingStatusLabel, bookingTransitions, paymentMethodLabel } from "@/lib/labels";
import { formatMoney, type Currency } from "@/lib/money";
import { Card, PageHeader, StatusBadge } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Flash } from "@/components/ui/Flash";
import { addBookingItem, changeBookingStatus, createQuote, deleteBookingItem, deletePayment, recordPayment, updateBookingDetails } from "../actions";

const QUOTE_STATUS: Record<string, string> = { draft: "Borrador", sent: "Enviada", accepted: "Aceptada", expired: "Vencida", cancelled: "Cancelada" };

export default async function BookingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { supabase, profile } = await requireStaff();
  const { id } = await params;
  const sp = await searchParams;

  const [{ data: b }, { data: items }, { data: quotes }, { data: payments }, { data: balance }, { data: depositSetting }] = await Promise.all([
    supabase.from("bookings").select("*, couples(id, slug, partner_one_name, partner_two_name, email, whatsapp, venue, city), services(name), inquiries(id)").eq("id", id).maybeSingle(),
    supabase.from("booking_items").select("*").eq("booking_id", id).order("sort_order"),
    supabase.from("quotes").select("*").eq("booking_id", id).order("created_at", { ascending: false }),
    supabase.from("payments").select("*").eq("booking_id", id).order("paid_at", { ascending: false }),
    supabase.from("booking_balances").select("*").eq("booking_id", id).maybeSingle(),
    supabase.from("settings").select("value").eq("key", "deposit_percent").maybeSingle(),
  ]);
  if (!b) notFound();

  const cur = b.currency as Currency;
  const couple = b.couples as { id: string; partner_one_name: string; partner_two_name: string; email: string; whatsapp: string | null; venue: string | null; city: string | null };
  const total = balance?.total_cents ?? 0;
  const paid = balance?.paid_cents ?? 0;
  const isAdmin = profile.role === "owner" || profile.role === "admin";
  const next = bookingTransitions[b.status] ?? [];

  return (
    <>
      <PageHeader
        title={`${couple.partner_one_name} & ${couple.partner_two_name}`}
        description={`${formatDate(b.event_date)} · ${(b.services as { name: string } | null)?.name ?? "Servicio por definir"}`}
        action={<div className="flex items-center gap-3"><StatusBadge status={b.status} kind="booking" /><Link href="/admin/reservas" className="text-[16px] md:text-[13px] text-black/65">← Reservas</Link></div>}
      />
      <Flash ok={sp.ok} error={sp.error} />

      {b.status === "pre_reserved" && b.hold_expires_at && (
        <p className="mb-6 bg-beige p-3 text-[16px] md:text-[14px]">Pre-reserva vigente hasta el {formatDateTime(b.hold_expires_at)}. Si no se registra el anticipo, vuelve a «Cotizada» automáticamente.</p>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title="Conceptos">
            <table className="w-full text-[16px] md:text-[14px]">
              <tbody className="divide-y divide-black/5">
                {items?.map((i) => (
                  <tr key={i.id}>
                    <td className="py-2">{i.description}</td>
                    <td className="py-2 text-right text-black/65">{Number(i.quantity) !== 1 && `${i.quantity} × ${formatMoney(i.unit_price_cents, cur)}`}</td>
                    <td className="py-2 text-right">{formatMoney(i.total_cents, cur)}</td>
                    <td className="w-8 py-2 text-right">
                      <form action={deleteBookingItem}><input type="hidden" name="booking_id" value={id} /><input type="hidden" name="item_id" value={i.id} /><button className="text-black/65 hover:text-danger" aria-label="Quitar">×</button></form>
                    </td>
                  </tr>
                ))}
                <tr className="font-medium"><td className="pt-3">Total</td><td /><td className="pt-3 text-right">{formatMoney(total, cur)}</td><td /></tr>
              </tbody>
            </table>
            <form action={addBookingItem} className="mt-5 grid gap-2 sm:grid-cols-[1fr_80px_140px_auto]">
              <input type="hidden" name="booking_id" value={id} />
              <input name="description" placeholder="Concepto" required className="field py-2" />
              <input name="quantity" type="number" step="0.5" min="0.5" defaultValue={1} className="field py-2" aria-label="Cantidad" />
              <input name="unit_price" inputMode="decimal" placeholder={`Precio ${cur}`} required className="field py-2" />
              <SubmitButton variant="ghost">Agregar</SubmitButton>
            </form>
          </Card>

          <Card title="Cotizaciones">
            {quotes?.length ? (
              <ul className="mb-5 divide-y divide-black/5 text-[16px] md:text-[14px]">
                {quotes.map((q) => (
                  <li key={q.id} className="flex flex-wrap justify-between gap-2 py-2">
                    <span>{q.number} · {QUOTE_STATUS[q.status]}</span>
                    <span className="text-black/65">Total {formatMoney(q.total_cents, q.currency)} · anticipo {formatMoney(q.deposit_cents, q.currency)} · válida hasta {formatDate(q.valid_until, "short")}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mb-5 text-[16px] md:text-[14px] text-black/65">Aún no hay cotizaciones.</p>}
            <form action={createQuote} className="grid gap-3 sm:grid-cols-3">
              <input type="hidden" name="booking_id" value={id} />
              <label><span className="field-label">Descuento ({cur})</span><input name="discount" inputMode="decimal" className="field py-2" placeholder="0" /></label>
              <label><span className="field-label">Anticipo %</span><input name="deposit_percent" type="number" min={0} max={100} defaultValue={Number(depositSetting?.value ?? 30)} className="field py-2" /></label>
              <label><span className="field-label">Vigencia (días)</span><input name="valid_days" type="number" min={1} defaultValue={7} className="field py-2" /></label>
              <label className="sm:col-span-3"><span className="field-label">Notas para la pareja</span><textarea name="notes" rows={2} className="field" /></label>
              <label className="flex items-center gap-2 text-[16px] md:text-[14px] sm:col-span-2"><input type="checkbox" name="send" defaultChecked className="accent-[#962020]" /> Enviar por email a {couple.email}</label>
              <SubmitButton>Generar cotización</SubmitButton>
            </form>
          </Card>

          <Card title="Pagos">
            <div className="mb-4 grid grid-cols-3 gap-3 text-center">
              <div className="bg-beige/70 p-3"><p className="label">Total</p><p className="font-serif text-[24px]">{formatMoney(total, cur)}</p></div>
              <div className="bg-beige/70 p-3"><p className="label">Pagado</p><p className="font-serif text-[24px]">{formatMoney(paid, cur)}</p></div>
              <div className="bg-beige/70 p-3"><p className="label">Saldo</p><p className="font-serif text-[24px]">{formatMoney(total - paid, cur)}</p></div>
            </div>
            {payments?.length ? (
              <ul className="mb-5 divide-y divide-black/5 text-[16px] md:text-[14px]">
                {payments.map((pay) => (
                  <li key={pay.id} className={`flex flex-wrap items-center justify-between gap-2 py-2 ${pay.status !== "received" ? "text-black/65 line-through" : ""}`}>
                    <span>{formatDate(pay.paid_at.slice(0, 10), "short")} · {pay.kind === "deposit" ? "Anticipo" : pay.kind === "balance" ? "Balance" : "Otro"} · {paymentMethodLabel[pay.method]}{pay.reference ? ` · ${pay.reference}` : ""}</span>
                    <span className="flex items-center gap-3">
                      {formatMoney(pay.amount_cents, pay.currency)}{pay.exchange_rate ? ` @ ${pay.exchange_rate}` : ""}
                      {isAdmin && pay.status === "received" && (
                        <form action={deletePayment}><input type="hidden" name="booking_id" value={id} /><input type="hidden" name="payment_id" value={pay.id} /><SubmitButton variant="ghost" className="px-2 py-1 text-[10px]" confirm="¿Anular este pago?">Anular</SubmitButton></form>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
            {isAdmin ? (
              <form action={recordPayment} className="grid gap-3 sm:grid-cols-3">
                <input type="hidden" name="booking_id" value={id} />
                <label><span className="field-label">Monto</span><input name="amount" inputMode="decimal" required className="field py-2" /></label>
                <label><span className="field-label">Moneda</span><select name="currency" defaultValue={cur} className="field py-2"><option>USD</option><option>DOP</option></select></label>
                <label><span className="field-label">Tasa (si difiere)</span><input name="exchange_rate" inputMode="decimal" placeholder="ej. 0.0167" className="field py-2" /></label>
                <label><span className="field-label">Tipo</span><select name="kind" className="field py-2"><option value="deposit">Anticipo</option><option value="balance">Balance</option><option value="other">Otro</option></select></label>
                <label><span className="field-label">Método</span><select name="method" className="field py-2">{Object.entries(paymentMethodLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
                <label><span className="field-label">Fecha</span><input name="paid_at" type="date" defaultValue={todayISO()} className="field py-2" /></label>
                <label className="sm:col-span-2"><span className="field-label">Referencia / comprobante</span><input name="reference" className="field py-2" /></label>
                <div className="flex items-end"><SubmitButton className="w-full">Registrar pago</SubmitButton></div>
              </form>
            ) : <p className="text-[16px] md:text-[13px] text-black/65">Solo owner/admin pueden registrar pagos.</p>}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Estado de la reserva">
            {next.length ? (
              <form action={changeBookingStatus} className="space-y-3">
                <input type="hidden" name="id" value={id} />
                <select name="status" className="field py-2">
                  {next.map((s) => <option key={s} value={s}>{bookingStatusLabel[s]}</option>)}
                </select>
                <input name="reason" placeholder="Motivo / nota (opcional)" className="field py-2" />
                <SubmitButton className="w-full">Cambiar estado</SubmitButton>
              </form>
            ) : <p className="text-[16px] md:text-[14px] text-black/65">Estado final.</p>}
            <ul className="mt-4 space-y-1 text-[16px] md:text-[12px] text-black/65">
              <li>· «Pre-reservada» aparta la fecha por los días configurados en Ajustes.</li>
              <li>· «Confirmada» exige un pago registrado y respeta la capacidad por día.</li>
            </ul>
          </Card>

          <Card title="Pareja" action={<Link href={`/admin/clientes/${couple.id}`} className="text-[16px] md:text-[13px] text-black/65 hover:text-black">Ficha</Link>}>
            <p className="text-[16px] md:text-[14px]">{couple.email}</p>
            <p className="text-[16px] md:text-[14px]">{couple.whatsapp}</p>
            <p className="mt-2 text-[16px] md:text-[13px] text-black/65">{[couple.venue, couple.city].filter(Boolean).join(", ")}</p>
            {(b.inquiries as { id: string } | null)?.id && <Link href={`/admin/leads/${(b.inquiries as { id: string }).id}`} className="mt-3 block text-[16px] md:text-[13px] underline">Ver solicitud original</Link>}
          </Card>

          <Card title="Detalles">
            <form action={updateBookingDetails} className="space-y-3">
              <input type="hidden" name="id" value={id} />
              <label className="block"><span className="field-label">Fecha del evento</span><input name="event_date" type="date" defaultValue={b.event_date} required className="field py-2" /></label>
              <label className="block"><span className="field-label">Moneda de la reserva</span><select name="currency" defaultValue={cur} className="field py-2"><option>USD</option><option>DOP</option></select></label>
              <label className="block"><span className="field-label">Notas internas</span><textarea name="notes" rows={3} defaultValue={b.notes ?? ""} className="field" /></label>
              <SubmitButton variant="ghost" className="w-full">Guardar</SubmitButton>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}

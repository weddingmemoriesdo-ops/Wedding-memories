"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { dbMessage, flash } from "@/lib/flash";
import { bookingStatusLabel, bookingTransitions } from "@/lib/labels";
import { formatMoney, parseMoneyToCents, type Currency } from "@/lib/money";
import { formatDate } from "@/lib/dates";
import { emailLayout, sendEmail } from "@/lib/email";

const p = (id: string) => `/admin/reservas/${id}`;

export async function changeBookingStatus(formData: FormData) {
  const { supabase, profile } = await requireStaff();
  const id = String(formData.get("id"));
  const to = String(formData.get("status"));
  const reason = String(formData.get("reason") ?? "").trim() || null;

  const { data: booking } = await supabase
    .from("bookings")
    .select("id, status, inquiry_id, event_date, couples(email, partner_one_name, partner_two_name)")
    .eq("id", id)
    .single();
  if (!booking) flash("/admin/reservas", "error", "Reserva no encontrada.");
  if (!bookingTransitions[booking.status]?.includes(to)) flash(p(id), "error", `No se puede pasar de ${bookingStatusLabel[booking.status]} a ${bookingStatusLabel[to]}.`);

  // La base de datos valida capacidad del día, fechas bloqueadas y anticipo antes de confirmar.
  const { error } = await supabase.from("bookings").update({ status: to, status_reason: reason, ...(to === "pre_reserved" ? { hold_expires_at: null } : {}) }).eq("id", id);
  if (error) flash(p(id), "error", dbMessage(error));

  if (booking.inquiry_id) {
    const leadStatus = to === "confirmed" || to === "completed" ? "won" : to === "quoted" || to === "pre_reserved" ? "quoted" : to === "cancelled" || to === "rejected" ? "lost" : null;
    if (leadStatus) await supabase.from("inquiries").update({ status: leadStatus }).eq("id", booking.inquiry_id);
    await supabase.from("inquiry_events").insert({
      inquiry_id: booking.inquiry_id, author_id: profile.id, kind: "status_change",
      body: `Reserva → ${bookingStatusLabel[to]}${reason ? `: ${reason}` : ""}`,
    });
  }

  const couple = booking.couples as unknown as { email: string; partner_one_name: string; partner_two_name: string } | null;
  if (to === "confirmed" && couple) {
    await sendEmail({
      to: couple.email,
      template: "couple_booking_confirmed",
      subject: "¡Su fecha está confirmada! — Wedding Memories",
      related: { table: "bookings", id },
      html: emailLayout({
        title: `${couple.partner_one_name} & ${couple.partner_two_name}, ¡nos vemos en su boda!`,
        paragraphs: [
          `Recibimos su anticipo y su fecha del ${formatDate(booking.event_date)} queda oficialmente reservada.`,
          "En los próximos días les compartiremos los siguientes pasos y el acceso a su portal privado.",
        ],
      }),
    });
  }

  revalidatePath("/admin/reservas");
  flash(p(id), "ok", `Estado: ${bookingStatusLabel[to]}.`);
}

export async function updateBookingDetails(formData: FormData) {
  const { supabase } = await requireStaff();
  const id = String(formData.get("id"));
  const { error } = await supabase
    .from("bookings")
    .update({
      event_date: String(formData.get("event_date")),
      currency: String(formData.get("currency")),
      notes: String(formData.get("notes") ?? "").trim() || null,
    })
    .eq("id", id);
  if (error) flash(p(id), "error", dbMessage(error));
  flash(p(id), "ok", "Reserva actualizada.");
}

export async function addBookingItem(formData: FormData) {
  const { supabase } = await requireStaff();
  const id = String(formData.get("booking_id"));
  const description = String(formData.get("description") ?? "").trim();
  const quantity = Number(formData.get("quantity") || 1);
  const unit = parseMoneyToCents(formData.get("unit_price"));
  if (!description || unit == null || !(quantity > 0)) flash(p(id), "error", "Completa descripción, cantidad y precio.");
  const { error } = await supabase.from("booking_items").insert({ booking_id: id, description, quantity, unit_price_cents: unit });
  if (error) flash(p(id), "error", dbMessage(error));
  revalidatePath(p(id));
}

export async function deleteBookingItem(formData: FormData) {
  const { supabase } = await requireStaff();
  const id = String(formData.get("booking_id"));
  await supabase.from("booking_items").delete().eq("id", String(formData.get("item_id")));
  revalidatePath(p(id));
}

export async function createQuote(formData: FormData) {
  const { supabase } = await requireStaff();
  const id = String(formData.get("booking_id"));
  const send = formData.get("send") === "on";

  const { data: booking } = await supabase
    .from("bookings")
    .select("id, currency, event_date, status, couples(email, partner_one_name, partner_two_name), booking_items(description, quantity, total_cents)")
    .eq("id", id)
    .single();
  if (!booking) flash("/admin/reservas", "error", "Reserva no encontrada.");
  const items = (booking.booking_items ?? []) as { description: string; quantity: number; total_cents: number }[];
  if (!items.length) flash(p(id), "error", "Agrega al menos un concepto antes de cotizar.");

  const currency = booking.currency as Currency;
  const subtotal = items.reduce((s, i) => s + Number(i.total_cents), 0);
  const discount = parseMoneyToCents(formData.get("discount")) ?? 0;
  const total = subtotal - discount;
  const depositPercent = Number(formData.get("deposit_percent") || 30);
  const deposit = Math.round((total * depositPercent) / 100);
  const validDays = Number(formData.get("valid_days") || 7);
  const validUntil = new Date(Date.now() + validDays * 86400000).toISOString().slice(0, 10);

  if (discount > subtotal) flash(p(id), "error", "El descuento no puede superar el subtotal.");

  const { data: quote, error } = await supabase
    .from("quotes")
    .insert({
      booking_id: id, currency, subtotal_cents: subtotal, discount_cents: discount, deposit_cents: deposit,
      valid_until: validUntil, notes: String(formData.get("notes") ?? "").trim() || null,
      status: send ? "sent" : "draft", sent_at: send ? new Date().toISOString() : null,
    })
    .select("id, number")
    .single();
  if (error || !quote) flash(p(id), "error", dbMessage(error));

  if (booking.status === "in_review" || booking.status === "requested") {
    await supabase.from("bookings").update({ status: "quoted" }).eq("id", id);
  }

  const couple = booking.couples as unknown as { email: string; partner_one_name: string; partner_two_name: string } | null;
  if (send && couple) {
    const result = await sendEmail({
      to: couple.email,
      template: "couple_quote_sent",
      subject: `Su cotización ${quote.number} — Wedding Memories`,
      related: { table: "quotes", id: quote.id },
      html: emailLayout({
        title: `Cotización ${quote.number}`,
        paragraphs: [
          `Boda del ${formatDate(booking.event_date)}`,
          ...items.map((i) => `${i.description}${Number(i.quantity) !== 1 ? ` × ${i.quantity}` : ""}: ${formatMoney(Number(i.total_cents), currency)}`),
          discount ? `Descuento: −${formatMoney(discount, currency)}` : "",
          `Total: ${formatMoney(total, currency)}`,
          `Anticipo para reservar (${depositPercent}%): ${formatMoney(deposit, currency)}`,
          `Válida hasta el ${formatDate(validUntil)}. La fecha se reserva al recibir el anticipo.`,
          "Respondan este correo para aprobarla o hacer cambios.",
        ].filter(Boolean),
      }),
    });
    if (!result.ok) flash(p(id), "error", `Cotización guardada, pero el email no salió: ${result.error}`);
  }
  flash(p(id), "ok", send ? `Cotización ${quote.number} enviada.` : `Cotización ${quote.number} guardada como borrador.`);
}

export async function recordPayment(formData: FormData) {
  const { supabase, profile } = await requireStaff({ minRole: "admin" });
  const id = String(formData.get("booking_id"));
  const amount = parseMoneyToCents(formData.get("amount"));
  if (!amount) flash(p(id), "error", "Monto inválido.");
  const rate = String(formData.get("exchange_rate") ?? "").trim();
  const { error } = await supabase.from("payments").insert({
    booking_id: id,
    kind: String(formData.get("kind")),
    method: String(formData.get("method")),
    amount_cents: amount,
    currency: String(formData.get("currency")),
    exchange_rate: rate ? Number(rate) : null,
    reference: String(formData.get("reference") ?? "").trim() || null,
    paid_at: String(formData.get("paid_at") || new Date().toISOString().slice(0, 10)),
    recorded_by: profile.id,
    status: "received",
  });
  if (error) flash(p(id), "error", dbMessage(error));
  flash(p(id), "ok", "Pago registrado.");
}

export async function deletePayment(formData: FormData) {
  const { supabase } = await requireStaff({ minRole: "admin" });
  const id = String(formData.get("booking_id"));
  const { error } = await supabase.from("payments").update({ status: "refunded" }).eq("id", String(formData.get("payment_id")));
  if (error) flash(p(id), "error", dbMessage(error));
  flash(p(id), "ok", "Pago marcado como reembolsado/anulado.");
}

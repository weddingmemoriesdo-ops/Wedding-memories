"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { dbMessage, flash } from "@/lib/flash";
import { inquiryStatusLabel } from "@/lib/labels";
import { slugify } from "@/lib/slug";

const STATUSES = Object.keys(inquiryStatusLabel);

export async function updateLeadStatus(formData: FormData) {
  const { supabase, profile } = await requireStaff();
  const id = String(formData.get("id"));
  const status = String(formData.get("status"));
  const path = `/admin/leads/${id}`;
  if (!STATUSES.includes(status)) flash(path, "error", "Estado inválido.");

  const { error } = await supabase.from("inquiries").update({ status }).eq("id", id);
  if (error) flash(path, "error", dbMessage(error));
  await supabase.from("inquiry_events").insert({
    inquiry_id: id, author_id: profile.id, kind: "status_change", body: `Estado → ${inquiryStatusLabel[status]}`,
  });
  revalidatePath("/admin/leads");
  flash(path, "ok", "Estado actualizado.");
}

export async function addLeadNote(formData: FormData) {
  const { supabase, profile } = await requireStaff();
  const id = String(formData.get("id"));
  const body = String(formData.get("body") ?? "").trim();
  const kind = formData.get("kind") === "call" ? "call" : "note";
  if (!body) flash(`/admin/leads/${id}`, "error", "La nota está vacía.");
  const { error } = await supabase.from("inquiry_events").insert({ inquiry_id: id, author_id: profile.id, kind, body });
  if (error) flash(`/admin/leads/${id}`, "error", dbMessage(error));
  revalidatePath(`/admin/leads/${id}`);
}

export async function assignLead(formData: FormData) {
  const { supabase } = await requireStaff();
  const id = String(formData.get("id"));
  const assigned = String(formData.get("assigned_to") ?? "") || null;
  await supabase.from("inquiries").update({ assigned_to: assigned }).eq("id", id);
  revalidatePath(`/admin/leads/${id}`);
}

/** Crea la pareja (cliente) y una reserva "En revisión" a partir de la solicitud. No reserva la fecha. */
export async function convertLeadToBooking(formData: FormData) {
  const { supabase, profile } = await requireStaff();
  const id = String(formData.get("id"));
  const path = `/admin/leads/${id}`;

  const { data: lead, error: leadErr } = await supabase.from("inquiries").select("*").eq("id", id).single();
  if (leadErr || !lead) flash(path, "error", "No se encontró la solicitud.");
  if (lead.couple_id) {
    const { data: existing } = await supabase.from("bookings").select("id").eq("inquiry_id", id).maybeSingle();
    if (existing) redirect(`/admin/reservas/${existing.id}`);
  }

  // 1. Cliente (pareja) con slug único
  let coupleId: string = lead.couple_id;
  if (!coupleId) {
    const base = slugify(`${lead.partner_one_name} y ${lead.partner_two_name}`) || "pareja";
    const { data: taken } = await supabase.from("couples").select("slug").like("slug", `${base}%`);
    const used = new Set((taken ?? []).map((t) => t.slug));
    let slug = base;
    for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;

    const { data: couple, error } = await supabase
      .from("couples")
      .insert({
        slug,
        partner_one_name: lead.partner_one_name,
        partner_two_name: lead.partner_two_name,
        email: lead.email,
        whatsapp: lead.whatsapp,
        wedding_date: lead.wedding_date,
        venue: lead.venue,
        city: lead.city,
        country: lead.country,
        preferred_currency: lead.preferred_currency,
      })
      .select("id")
      .single();
    if (error || !couple) flash(path, "error", dbMessage(error));
    coupleId = couple.id;
  }

  // 2. Reserva en revisión
  const currency = lead.preferred_currency as "USD" | "DOP";
  const { data: booking, error: bErr } = await supabase
    .from("bookings")
    .insert({
      couple_id: coupleId,
      inquiry_id: id,
      service_id: lead.service_id,
      package_id: lead.package_id,
      event_date: lead.wedding_date,
      currency,
      status: "in_review",
    })
    .select("id")
    .single();
  if (bErr || !booking) flash(path, "error", dbMessage(bErr));

  // 3. Conceptos iniciales a precio de catálogo (editables en la reserva)
  const priceCol = currency === "USD" ? "price_usd_cents" : "price_dop_cents";
  const items: { booking_id: string; description: string; unit_price_cents: number; source_package_id?: string; source_addon_id?: string; sort_order: number }[] = [];
  if (lead.package_id) {
    const { data: pkg } = await supabase.from("service_packages").select(`id, name, ${priceCol}, services(name)`).eq("id", lead.package_id).maybeSingle();
    if (pkg) {
      const svc = (pkg as unknown as { services: { name: string } | null }).services;
      items.push({
        booking_id: booking.id,
        description: `${svc?.name ?? "Servicio"} — ${pkg.name}`,
        unit_price_cents: (pkg as Record<string, unknown>)[priceCol] as number ?? 0,
        source_package_id: pkg.id,
        sort_order: 0,
      });
    }
  }
  if (lead.addon_ids?.length) {
    const { data: addons } = await supabase.from("service_addons").select(`id, name, ${priceCol}`).in("id", lead.addon_ids);
    (addons ?? []).forEach((a, i) =>
      items.push({
        booking_id: booking.id,
        description: (a as { name: string }).name,
        unit_price_cents: ((a as Record<string, unknown>)[priceCol] as number) ?? 0,
        source_addon_id: (a as { id: string }).id,
        sort_order: i + 1,
      }),
    );
  }
  if (items.length) await supabase.from("booking_items").insert(items);

  await supabase.from("inquiries").update({ couple_id: coupleId, status: lead.status === "new" ? "contacted" : lead.status }).eq("id", id);
  await supabase.from("inquiry_events").insert({ inquiry_id: id, author_id: profile.id, kind: "status_change", body: "Convertida en reserva (en revisión)" });

  revalidatePath("/admin/leads");
  revalidatePath("/admin/reservas");
  redirect(`/admin/reservas/${booking.id}?ok=${encodeURIComponent("Reserva creada en revisión. La fecha aún no está bloqueada.")}`);
}

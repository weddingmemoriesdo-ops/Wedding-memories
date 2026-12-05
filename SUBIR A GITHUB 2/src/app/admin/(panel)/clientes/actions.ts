"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { dbMessage, flash } from "@/lib/flash";
import { slugify } from "@/lib/slug";

function coupleFields(formData: FormData) {
  const s = (k: string) => String(formData.get(k) ?? "").trim() || null;
  return {
    partner_one_name: s("partner_one_name")!,
    partner_two_name: s("partner_two_name")!,
    email: s("email")!,
    whatsapp: s("whatsapp"),
    wedding_date: s("wedding_date"),
    venue: s("venue"),
    city: s("city"),
    country: s("country"),
    preferred_currency: s("preferred_currency") ?? "USD",
    internal_notes: s("internal_notes"),
  };
}

export async function createCouple(formData: FormData) {
  const { supabase } = await requireStaff();
  const fields = coupleFields(formData);
  if (!fields.partner_one_name || !fields.partner_two_name || !fields.email) flash("/admin/clientes/nuevo", "error", "Nombres y email son obligatorios.");
  const slug = slugify(String(formData.get("slug") || `${fields.partner_one_name} y ${fields.partner_two_name}`));
  const { data, error } = await supabase.from("couples").insert({ ...fields, slug }).select("id").single();
  if (error || !data) flash("/admin/clientes/nuevo", "error", dbMessage(error));
  revalidatePath("/admin/clientes");
  redirect(`/admin/clientes/${data.id}?ok=${encodeURIComponent("Cliente creado.")}`);
}

export async function updateCouple(formData: FormData) {
  const { supabase } = await requireStaff();
  const id = String(formData.get("id"));
  const slug = slugify(String(formData.get("slug") ?? ""));
  if (!slug) flash(`/admin/clientes/${id}`, "error", "El slug no puede quedar vacío.");
  const { error } = await supabase
    .from("couples")
    .update({ ...coupleFields(formData), slug, portal_enabled: formData.get("portal_enabled") === "on" })
    .eq("id", id);
  if (error) flash(`/admin/clientes/${id}`, "error", dbMessage(error));
  revalidatePath("/admin/clientes");
  flash(`/admin/clientes/${id}`, "ok", "Cambios guardados.");
}

/** Da acceso al portal: crea/invita la cuenta de la pareja y la vincula. */
export async function inviteCoupleToPortal(formData: FormData) {
  await requireStaff({ minRole: "admin" });
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const id = String(formData.get("id"));
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const path = `/admin/clientes/${id}`;
  if (!email) flash(path, "error", "Falta el email.");

  const admin = createAdminClient();
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  let userId: string | null = null;

  const { data: invited, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: `${site}/auth/confirm?next=/clientes` });
  if (invited?.user) userId = invited.user.id;
  else if (error) {
    // Ya existe: lo buscamos por email en profiles.
    const { data: existing } = await admin.from("profiles").select("id, role").eq("email", email).maybeSingle();
    if (!existing) flash(path, "error", error.message);
    if (existing.role !== "client") flash(path, "error", "Ese email pertenece al equipo.");
    userId = existing.id;
    await admin.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: `${site}/auth/confirm?next=/clientes` } });
  }

  const { error: linkErr } = await admin.from("couple_members").upsert({ couple_id: id, user_id: userId, member_role: "couple" });
  if (linkErr) flash(path, "error", dbMessage(linkErr));
  await admin.from("couples").update({ portal_enabled: true }).eq("id", id);
  revalidatePath(path);
  flash(path, "ok", `Acceso enviado a ${email}.`);
}

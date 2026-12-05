"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { dbMessage, flash } from "@/lib/flash";

const P = "/admin/ajustes";

export async function saveSettings(formData: FormData) {
  const { supabase } = await requireStaff({ minRole: "admin" });
  const text = (k: string) => String(formData.get(k) ?? "").trim() || null;
  const int = (k: string, min: number, max: number) => {
    const n = Number(formData.get(k));
    return Number.isInteger(n) && n >= min && n <= max ? n : null;
  };

  const capacity = int("max_weddings_per_day", 1, 10);
  const hold = int("hold_days", 1, 60);
  const deposit = int("deposit_percent", 0, 100);
  if (capacity == null || hold == null || deposit == null) flash(P, "error", "Revisa capacidad (1–10), días de pre-reserva (1–60) y anticipo (0–100).");

  const hero = text("hero_media_path");
  const rows = [
    { key: "max_weddings_per_day", value: capacity, is_public: false },
    { key: "hold_days", value: hold, is_public: false },
    { key: "deposit_percent", value: deposit, is_public: false },
    { key: "contact_email", value: text("contact_email"), is_public: true },
    { key: "contact_whatsapp", value: text("contact_whatsapp"), is_public: true },
    { key: "instagram_url", value: text("instagram_url"), is_public: true },
    { key: "tiktok_url", value: text("tiktok_url"), is_public: true },
    { key: "calcom_link", value: text("calcom_link"), is_public: true },
    { key: "hero_media_path", value: hero, is_public: true },
    { key: "site_music_path", value: text("site_music_path"), is_public: true },
    { key: "site_music_credit", value: text("site_music_credit"), is_public: true },
    { key: "about_photo_1_path", value: text("about_photo_1_path"), is_public: true },
    { key: "about_photo_2_path", value: text("about_photo_2_path"), is_public: true },
    { key: "hero_media_kind", value: hero && /\.(mp4|webm|mov)$/i.test(hero) ? "video" : "photo", is_public: true },
  ];
  const { error } = await supabase.from("settings").upsert(rows, { onConflict: "key" });
  if (error) flash(P, "error", dbMessage(error));
  revalidatePath("/", "layout");
  flash(P, "ok", "Ajustes guardados.");
}

/** Invita a alguien al equipo: recibe un email para crear su contraseña. Solo owner. */
export async function inviteTeamMember(formData: FormData) {
  await requireStaff({ minRole: "owner" });
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role"));
  const fullName = String(formData.get("full_name") ?? "").trim();
  if (!email || !["admin", "editor"].includes(role)) flash(P, "error", "Email y rol válidos son obligatorios.");

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName || null },
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/admin/cuenta/seguridad`,
  });
  if (error || !data.user) flash(P, "error", error?.message ?? "No se pudo invitar.");
  // El perfil lo crea el trigger handle_new_user; asignamos el rol con la service_role.
  const { error: roleErr } = await admin.from("profiles").upsert({ id: data.user.id, email, full_name: fullName || null, role });
  if (roleErr) flash(P, "error", dbMessage(roleErr));
  flash(P, "ok", `Invitación enviada a ${email}.`);
}

export async function changeRole(formData: FormData) {
  const { supabase, profile } = await requireStaff({ minRole: "owner" });
  const id = String(formData.get("id"));
  const role = String(formData.get("role"));
  if (id === profile.id) flash(P, "error", "No puedes cambiar tu propio rol.");
  if (!["admin", "editor", "client"].includes(role)) flash(P, "error", "Rol inválido.");
  const { error } = await supabase.from("profiles").update({ role }).eq("id", id);
  if (error) flash(P, "error", dbMessage(error));
  flash(P, "ok", role === "client" ? "Acceso al panel retirado." : "Rol actualizado.");
}

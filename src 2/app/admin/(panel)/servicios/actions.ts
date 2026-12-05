"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { dbMessage, flash } from "@/lib/flash";
import { parseMoneyToCents } from "@/lib/money";
import { slugify } from "@/lib/slug";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;
const lines = (f: FormData, k: string) => String(f.get(k) ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
const p = (id: string) => `/admin/servicios/${id}`;

function revalidateSite(slug?: string) {
  revalidatePath("/");
  revalidatePath("/servicios");
  revalidatePath("/reservar");
  if (slug) revalidatePath(`/servicios/${slug}`);
}

export async function createService(formData: FormData) {
  const { supabase } = await requireStaff();
  const name = str(formData, "name");
  if (!name) flash("/admin/servicios", "error", "Escribe un nombre.");
  const { data, error } = await supabase.from("services").insert({ name, slug: slugify(name), sort_order: 99 }).select("id").single();
  if (error || !data) flash("/admin/servicios", "error", dbMessage(error));
  redirect(p(data.id));
}

export async function updateService(formData: FormData) {
  const { supabase } = await requireStaff();
  const id = String(formData.get("id"));
  const slug = slugify(String(formData.get("slug") ?? ""));
  const hero = str(formData, "hero_media_path");
  const { error } = await supabase.from("services").update({
    name: str(formData, "name"),
    slug,
    tagline: str(formData, "tagline"),
    description: str(formData, "description"),
    includes: lines(formData, "includes"),
    hero_media_path: hero,
    hero_media_kind: hero ? (/\.(mp4|webm|mov)$/i.test(hero) ? "video" : "photo") : null,
    show_prices: formData.get("show_prices") === "on",
    is_active: formData.get("is_active") === "on",
    sort_order: Number(formData.get("sort_order") || 0),
  }).eq("id", id);
  if (error) flash(p(id), "error", dbMessage(error));
  revalidateSite(slug);
  flash(p(id), "ok", "Servicio guardado.");
}

export async function savePackage(formData: FormData) {
  const { supabase } = await requireStaff();
  const serviceId = String(formData.get("service_id"));
  const pkgId = str(formData, "package_id");
  const row = {
    service_id: serviceId,
    name: str(formData, "name"),
    description: str(formData, "description"),
    includes: lines(formData, "includes"),
    hours: formData.get("hours") ? Number(formData.get("hours")) : null,
    price_usd_cents: parseMoneyToCents(formData.get("price_usd")),
    price_dop_cents: parseMoneyToCents(formData.get("price_dop")),
    is_featured: formData.get("is_featured") === "on",
    is_active: formData.get("is_active") === "on",
    sort_order: Number(formData.get("sort_order") || 0),
  };
  if (!row.name) flash(p(serviceId), "error", "El paquete necesita nombre.");
  const { error } = pkgId
    ? await supabase.from("service_packages").update(row).eq("id", pkgId)
    : await supabase.from("service_packages").insert(row);
  if (error) flash(p(serviceId), "error", dbMessage(error));
  revalidateSite();
  flash(p(serviceId), "ok", "Paquete guardado.");
}

export async function saveAddon(formData: FormData) {
  const { supabase } = await requireStaff();
  const serviceId = String(formData.get("service_id"));
  const addonId = str(formData, "addon_id");
  const row = {
    service_id: formData.get("global") === "on" ? null : serviceId,
    name: str(formData, "name"),
    description: str(formData, "description"),
    unit: String(formData.get("unit") ?? "flat"),
    price_usd_cents: parseMoneyToCents(formData.get("price_usd")),
    price_dop_cents: parseMoneyToCents(formData.get("price_dop")),
    is_active: formData.get("is_active") === "on",
    sort_order: Number(formData.get("sort_order") || 0),
  };
  if (!row.name) flash(p(serviceId), "error", "El add-on necesita nombre.");
  const { error } = addonId
    ? await supabase.from("service_addons").update(row).eq("id", addonId)
    : await supabase.from("service_addons").insert(row);
  if (error) flash(p(serviceId), "error", dbMessage(error));
  revalidateSite();
  flash(p(serviceId), "ok", "Add-on guardado.");
}

export async function saveFaq(formData: FormData) {
  const { supabase } = await requireStaff();
  const serviceId = String(formData.get("service_id"));
  const faqId = str(formData, "faq_id");
  const row = { service_id: serviceId, question: str(formData, "question"), answer: str(formData, "answer"), sort_order: Number(formData.get("sort_order") || 0) };
  if (!row.question || !row.answer) flash(p(serviceId), "error", "Pregunta y respuesta son obligatorias.");
  const { error } = faqId ? await supabase.from("service_faqs").update(row).eq("id", faqId) : await supabase.from("service_faqs").insert(row);
  if (error) flash(p(serviceId), "error", dbMessage(error));
  revalidateSite();
  flash(p(serviceId), "ok", "Pregunta guardada.");
}

const DELETABLE = { package: "service_packages", addon: "service_addons", faq: "service_faqs", media: "service_media" } as const;

export async function deleteServiceChild(formData: FormData) {
  const { supabase } = await requireStaff();
  const serviceId = String(formData.get("service_id"));
  const kind = String(formData.get("kind")) as keyof typeof DELETABLE;
  const table = DELETABLE[kind];
  if (!table) flash(p(serviceId), "error", "Tipo inválido.");
  const { data: row } = kind === "media"
    ? await supabase.from("service_media").select("storage_path").eq("id", String(formData.get("child_id"))).maybeSingle()
    : { data: null };
  const { error } = await supabase.from(table).delete().eq("id", String(formData.get("child_id")));
  if (error) flash(p(serviceId), "error", dbMessage(error));
  if (row?.storage_path) await supabase.storage.from("services").remove([row.storage_path]);
  revalidateSite();
  flash(p(serviceId), "ok", "Eliminado.");
}

export async function registerServiceMedia(serviceId: string, items: { path: string; kind: "photo" | "video" }[]) {
  const { supabase } = await requireStaff();
  const { count } = await supabase.from("service_media").select("id", { count: "exact", head: true }).eq("service_id", serviceId);
  await supabase.from("service_media").insert(items.map((m, i) => ({ service_id: serviceId, storage_path: m.path, kind: m.kind, sort_order: (count ?? 0) + i })));
  revalidatePath(p(serviceId));
  revalidateSite();
}

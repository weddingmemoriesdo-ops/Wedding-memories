"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { dbMessage, flash } from "@/lib/flash";
import { slugify } from "@/lib/slug";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;
const p = (id: string) => `/admin/portfolio/${id}`;

function revalidateSite(slug?: string | null) {
  revalidatePath("/");
  revalidatePath("/portfolio");
  if (slug) revalidatePath(`/portfolio/${slug}`);
}

export async function createProject(formData: FormData) {
  const { supabase } = await requireStaff();
  const title = str(formData, "title");
  if (!title) flash("/admin/portfolio", "error", "Escribe un título.");
  const base = slugify(title) || "boda";
  let { data, error } = await supabase.from("portfolio_projects").insert({ title, couple_names: title, slug: base }).select("id").single();
  // Si el enlace ya existe, crea uno distinto en vez de fallar (ej. darcy-y-oliver-2).
  for (let n = 2; error?.code === "23505" && n < 10; n++) {
    ({ data, error } = await supabase.from("portfolio_projects").insert({ title, couple_names: title, slug: `${base}-${n}` }).select("id").single());
  }
  if (error || !data) flash("/admin/portfolio", "error", `${dbMessage(error)} [${error?.code ?? "?"}: ${error?.message ?? "sin detalle"}]`);
  redirect(p(data!.id));
}

export async function updateProject(formData: FormData) {
  const { supabase } = await requireStaff();
  const id = String(formData.get("id"));
  const slug = slugify(String(formData.get("slug") ?? ""));
  const isPublished = formData.get("is_published") === "on";
  const { data: current } = await supabase.from("portfolio_projects").select("published_at, slug").eq("id", id).single();
  const { error } = await supabase.from("portfolio_projects").update({
    title: str(formData, "title"),
    slug,
    couple_names: str(formData, "couple_names"),
    location: str(formData, "location"),
    event_date: str(formData, "event_date"),
    summary: str(formData, "summary"),
    body: str(formData, "body"),
    cover_path: str(formData, "cover_path"),
    category_id: str(formData, "category_id"),
    client_type: formData.get("client_type") === "planner" ? "planner" : "couple",
    client_name: str(formData, "client_name"),
    is_published: isPublished,
    is_featured: formData.get("is_featured") === "on",
    published_at: isPublished ? current?.published_at ?? new Date().toISOString() : current?.published_at ?? null,
    sort_order: Number(formData.get("sort_order") || 0),
  }).eq("id", id);
  if (error) flash(p(id), "error", dbMessage(error));
  if (isPublished && !str(formData, "cover_path")) flash(p(id), "error", "Guardado, pero falta la portada: el proyecto se verá sin imagen.");
  revalidateSite(slug);
  if (current?.slug && current.slug !== slug) revalidateSite(current.slug);
  flash(p(id), "ok", "Proyecto guardado.");
}

export async function registerProjectMedia(projectId: string, items: { path: string; kind: "photo" | "video"; width?: number; height?: number; poster?: string }[]) {
  const { supabase } = await requireStaff();
  const { count } = await supabase.from("portfolio_media").select("id", { count: "exact", head: true }).eq("project_id", projectId);
  await supabase.from("portfolio_media").insert(
    items.map((m, i) => ({ project_id: projectId, storage_path: m.path, kind: m.kind, width: m.width ?? null, height: m.height ?? null, poster_path: m.poster ?? null, sort_order: (count ?? 0) + i })),
  );
  revalidatePath(p(projectId));
  revalidateSite();
}

export async function setMediaPoster(mediaId: string, posterPath: string) {
  const { supabase } = await requireStaff();
  const { data } = await supabase.from("portfolio_media").update({ poster_path: posterPath }).eq("id", mediaId).select("project_id").single();
  if (data?.project_id) revalidatePath(p(data.project_id));
  revalidateSite();
}

export async function updateMedia(formData: FormData) {
  const { supabase } = await requireStaff();
  const projectId = String(formData.get("project_id"));
  const { error } = await supabase.from("portfolio_media").update({
    caption: str(formData, "caption"),
    alt: str(formData, "alt"),
    tag: str(formData, "tag"),
    sort_order: Number(formData.get("sort_order") || 0),
  }).eq("id", String(formData.get("media_id")));
  if (error) flash(p(projectId), "error", dbMessage(error));
  revalidatePath(p(projectId));
  revalidateSite();
}

export async function deleteMedia(formData: FormData) {
  const { supabase } = await requireStaff();
  const projectId = String(formData.get("project_id"));
  const mediaId = String(formData.get("media_id"));
  const { data } = await supabase.from("portfolio_media").select("storage_path").eq("id", mediaId).single();
  await supabase.from("portfolio_media").delete().eq("id", mediaId);
  if (data?.storage_path) await supabase.storage.from("portfolio").remove([data.storage_path]);
  revalidatePath(p(projectId));
  revalidateSite();
}

export async function deleteProject(formData: FormData) {
  const { supabase } = await requireStaff({ minRole: "admin" });
  const id = String(formData.get("id"));
  const { data: media } = await supabase.from("portfolio_media").select("storage_path").eq("project_id", id);
  const { data: proj } = await supabase.from("portfolio_projects").select("cover_path, slug").eq("id", id).single();
  const { error } = await supabase.from("portfolio_projects").delete().eq("id", id);
  if (error) flash(p(id), "error", dbMessage(error));
  const paths = [...(media ?? []).map((m) => m.storage_path), proj?.cover_path].filter(Boolean) as string[];
  if (paths.length) await supabase.storage.from("portfolio").remove(paths);
  revalidateSite(proj?.slug);
  redirect("/admin/portfolio?ok=" + encodeURIComponent("Proyecto eliminado."));
}

export async function saveCategory(formData: FormData) {
  const { supabase } = await requireStaff();
  const name = str(formData, "name");
  if (!name) flash("/admin/portfolio", "error", "Escribe un nombre de categoría.");
  const { error } = await supabase.from("portfolio_categories").insert({ name, slug: slugify(name) });
  if (error) flash("/admin/portfolio", "error", dbMessage(error));
  revalidateSite();
  flash("/admin/portfolio", "ok", "Categoría creada.");
}

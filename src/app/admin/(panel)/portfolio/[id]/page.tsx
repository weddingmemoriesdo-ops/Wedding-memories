import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { Card, Checkbox, Input, PageHeader, Textarea } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { MultiUpload, PosterFixer, SingleUpload } from "@/components/admin/uploads";
import { Media } from "@/components/site/Media";
import { Flash } from "@/components/ui/Flash";
import { deleteMedia, deleteProject, registerProjectMedia, setMediaPoster, updateMedia, updateProject } from "../actions";

const TAGS = [["", "Sin etiqueta"], ["recap", "Recap"], ["behind_the_scenes", "Behind the scenes"], ["montaje", "Montaje"], ["getting_ready", "Getting ready"], ["ceremonia", "Ceremonia"], ["bouquet", "Entrega del bouquet"], ["recepcion", "Recepción"], ["detail", "Detalle"], ["moment", "Momento"], ["trend", "Trend"]];

export default async function ProjectEditPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { supabase, profile } = await requireStaff();
  const { id } = await params;
  const sp = await searchParams;
  const [{ data: pr }, { data: media }, { data: categories }] = await Promise.all([
    supabase.from("portfolio_projects").select("*").eq("id", id).maybeSingle(),
    supabase.from("portfolio_media").select("*").eq("project_id", id).order("sort_order"),
    supabase.from("portfolio_categories").select("id, name").order("sort_order"),
  ]);
  if (!pr) notFound();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";

  return (
    <>
      <PageHeader
        title={pr.couple_names ?? pr.title}
        description={pr.is_published ? `Publicado · ${site}/portfolio/${pr.slug}` : "Borrador: no visible en el sitio"}
        action={<div className="flex gap-4 text-[16px] md:text-[13px]">{pr.is_published && <a href={`/portfolio/${pr.slug}`} target="_blank" className="text-black/65 underline">Ver ↗</a>}<Link href="/admin/portfolio" className="text-black/65">← Portfolio</Link></div>}
      />
      <Flash ok={sp.ok} error={sp.error} />

      <div className="space-y-6">
        <Card title="Proyecto">
          <form action={updateProject} className="grid gap-4 md:grid-cols-2">
            <input type="hidden" name="id" value={pr.id} />
            <Input label="Nombres de la pareja (título visible)" name="couple_names" defaultValue={pr.couple_names} />
            <Input label="Título interno" name="title" defaultValue={pr.title} required />
            <Input label="Slug (URL)" name="slug" defaultValue={pr.slug} required />
            <label className="block"><span className="field-label">Categoría</span>
              <select name="category_id" defaultValue={pr.category_id ?? ""} className="field"><option value="">Sin categoría</option>{categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            </label>
            <label className="block"><span className="field-label">Contenido hecho para</span>
              <select name="client_type" defaultValue={pr.client_type ?? "couple"} className="field"><option value="couple">Los novios</option><option value="planner">Wedding planner</option></select>
            </label>
            <Input label="Nombre de la wedding planner (si aplica)" name="client_name" defaultValue={pr.client_name} placeholder="Perla Marie" />
            <Input label="Lugar" name="location" defaultValue={pr.location} placeholder="Cap Cana, RD" />
            <Input label="Fecha" name="event_date" type="date" defaultValue={pr.event_date} />
            <Textarea label="Resumen (1–2 frases)" name="summary" defaultValue={pr.summary} rows={2} className="md:col-span-2" />
            <Textarea label="Historia (opcional)" name="body" defaultValue={pr.body} rows={6} className="md:col-span-2" />
            <SingleUpload bucket="portfolio" prefix={`projects/${pr.id}`} name="cover_path" defaultPath={pr.cover_path} label="Portada (vertical 4:5)" accept="image/*" />
            <div className="flex flex-col justify-end gap-2">
              <Input label="Orden" name="sort_order" type="number" defaultValue={pr.sort_order} />
              <Checkbox label="Publicado" name="is_published" defaultChecked={pr.is_published} />
              <Checkbox label="Destacado en el Home" name="is_featured" defaultChecked={pr.is_featured} />
            </div>
            <div className="md:col-span-2"><SubmitButton>Guardar proyecto</SubmitButton></div>
          </form>
        </Card>

        <Card title={`Fotos y videos (${media?.length ?? 0})`}>
          <PosterFixer bucket="portfolio" prefix={`projects/${pr.id}/media`} save={setMediaPoster}
            items={(media ?? []).filter((m) => m.kind === "video" && !m.poster_path).map((m) => ({ id: m.id, path: m.storage_path }))} />
          <MultiUpload bucket="portfolio" prefix={`projects/${pr.id}/media`} ownerId={pr.id} register={registerProjectMedia} />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {media?.map((m) => (
              <div key={m.id} className="border border-black/10 p-3">
                <Media bucket="portfolio" path={m.storage_path} kind={m.kind} poster={m.poster_path} className="aspect-[4/5] w-full" />
                <form action={updateMedia} className="mt-3 space-y-2">
                  <input type="hidden" name="project_id" value={pr.id} /><input type="hidden" name="media_id" value={m.id} />
                  <input name="caption" defaultValue={m.caption ?? ""} placeholder="Leyenda" className="field py-1.5 text-[16px] md:text-[13px]" />
                  <input name="alt" defaultValue={m.alt ?? ""} placeholder="Texto alternativo (accesibilidad)" className="field py-1.5 text-[16px] md:text-[13px]" />
                  <div className="flex gap-2">
                    <select name="tag" defaultValue={m.tag ?? ""} className="field py-1.5 text-[16px] md:text-[13px]">{TAGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                    <input name="sort_order" type="number" defaultValue={m.sort_order} className="field w-16 py-1.5 text-[16px] md:text-[13px]" aria-label="Orden" />
                  </div>
                  <SubmitButton variant="ghost" className="w-full text-[10px]">Guardar</SubmitButton>
                </form>
                <form action={deleteMedia} className="mt-2">
                  <input type="hidden" name="project_id" value={pr.id} /><input type="hidden" name="media_id" value={m.id} />
                  <SubmitButton variant="danger" className="w-full text-[10px]" confirm="¿Eliminar este archivo?">Eliminar</SubmitButton>
                </form>
              </div>
            ))}
          </div>
        </Card>

        {(profile.role === "owner" || profile.role === "admin") && (
          <form action={deleteProject}>
            <input type="hidden" name="id" value={pr.id} />
            <SubmitButton variant="danger" confirm="Se eliminará el proyecto y todos sus archivos. ¿Continuar?">Eliminar proyecto</SubmitButton>
          </form>
        )}
      </div>
    </>
  );
}

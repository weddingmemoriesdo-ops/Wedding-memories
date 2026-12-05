import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { centsToInput } from "@/lib/money";
import { Card, Checkbox, Input, PageHeader, Textarea } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { MultiUpload, SingleUpload } from "@/components/admin/uploads";
import { Media } from "@/components/site/Media";
import { Flash } from "@/components/ui/Flash";
import { deleteServiceChild, registerServiceMedia, saveAddon, saveFaq, savePackage, updateService } from "../actions";

function DeleteChild({ serviceId, kind, id }: { serviceId: string; kind: string; id: string }) {
  return (
    <form action={deleteServiceChild}>
      <input type="hidden" name="service_id" value={serviceId} /><input type="hidden" name="kind" value={kind} /><input type="hidden" name="child_id" value={id} />
      <SubmitButton variant="danger" confirm="¿Eliminar definitivamente?">Eliminar</SubmitButton>
    </form>
  );
}

export default async function ServiceEditPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { supabase } = await requireStaff();
  const { id } = await params;
  const sp = await searchParams;
  const [{ data: s }, { data: packages }, { data: addons }, { data: faqs }, { data: media }] = await Promise.all([
    supabase.from("services").select("*").eq("id", id).maybeSingle(),
    supabase.from("service_packages").select("*").eq("service_id", id).order("sort_order"),
    supabase.from("service_addons").select("*").or(`service_id.eq.${id},service_id.is.null`).order("sort_order"),
    supabase.from("service_faqs").select("*").eq("service_id", id).order("sort_order"),
    supabase.from("service_media").select("*").eq("service_id", id).order("sort_order"),
  ]);
  if (!s) notFound();

  return (
    <>
      <PageHeader title={s.name} description={`/servicios/${s.slug}`} action={<div className="flex gap-4 text-[16px] md:text-[13px]"><a href={`/servicios/${s.slug}`} target="_blank" className="text-black/65 underline">Ver en el sitio ↗</a><Link href="/admin/servicios" className="text-black/65">← Servicios</Link></div>} />
      <Flash ok={sp.ok} error={sp.error} />

      <div className="space-y-6">
        <Card title="Información">
          <form action={updateService} className="grid gap-4 md:grid-cols-2">
            <input type="hidden" name="id" value={s.id} />
            <Input label="Nombre" name="name" defaultValue={s.name} required />
            <Input label="Slug (URL)" name="slug" defaultValue={s.slug} required />
            <Input label="Frase corta" name="tagline" defaultValue={s.tagline} className="md:col-span-2" />
            <Textarea label="Descripción" name="description" defaultValue={s.description} rows={6} className="md:col-span-2" />
            <Textarea label="Qué incluye (una línea por punto)" name="includes" defaultValue={(s.includes ?? []).join("\n")} rows={5} />
            <SingleUpload bucket="services" prefix={`services/${s.id}`} name="hero_media_path" defaultPath={s.hero_media_path} label="Imagen o video principal (vertical 4:5)" />
            <Input label="Orden" name="sort_order" type="number" defaultValue={s.sort_order} />
            <div className="flex flex-col justify-end gap-2">
              <Checkbox label="Publicado en el sitio" name="is_active" defaultChecked={s.is_active} />
              <Checkbox label="Mostrar precios" name="show_prices" defaultChecked={s.show_prices} />
            </div>
            <div className="md:col-span-2"><SubmitButton>Guardar servicio</SubmitButton></div>
          </form>
        </Card>

        <Card title="Paquetes">
          <div className="space-y-4">
            {[...(packages ?? []), null].map((pkg) => (
              <details key={pkg?.id ?? "new"} open={!pkg && !packages?.length} className="border border-black/10 p-4">
                <summary className="cursor-pointer text-[16px] md:text-[14px]">{pkg ? `${pkg.name}${pkg.is_active ? "" : " (oculto)"}` : "+ Nuevo paquete"}</summary>
                <form action={savePackage} className="mt-4 grid gap-3 md:grid-cols-4">
                  <input type="hidden" name="service_id" value={s.id} />
                  {pkg && <input type="hidden" name="package_id" value={pkg.id} />}
                  <Input label="Nombre" name="name" defaultValue={pkg?.name} required className="md:col-span-2" />
                  <Input label="Horas" name="hours" type="number" step="0.5" defaultValue={pkg?.hours} />
                  <Input label="Orden" name="sort_order" type="number" defaultValue={pkg?.sort_order ?? 0} />
                  <Input label="Precio USD" name="price_usd" defaultValue={centsToInput(pkg?.price_usd_cents)} />
                  <Input label="Precio DOP" name="price_dop" defaultValue={centsToInput(pkg?.price_dop_cents)} />
                  <div className="flex flex-col justify-end gap-1 md:col-span-2">
                    <Checkbox label="Activo" name="is_active" defaultChecked={pkg?.is_active ?? true} />
                    <Checkbox label="Destacado" name="is_featured" defaultChecked={pkg?.is_featured} />
                  </div>
                  <Textarea label="Descripción" name="description" defaultValue={pkg?.description} rows={3} className="md:col-span-2" />
                  <Textarea label="Incluye (una línea por punto)" name="includes" defaultValue={(pkg?.includes ?? []).join("\n")} rows={3} className="md:col-span-2" />
                  <div className="flex gap-2 md:col-span-4"><SubmitButton variant="ghost">Guardar paquete</SubmitButton></div>
                </form>
                {pkg && <div className="mt-2"><DeleteChild serviceId={s.id} kind="package" id={pkg.id} /></div>}
              </details>
            ))}
          </div>
        </Card>

        <Card title="Add-ons">
          <div className="space-y-4">
            {[...(addons ?? []), null].map((a) => (
              <details key={a?.id ?? "new"} className="border border-black/10 p-4">
                <summary className="cursor-pointer text-[16px] md:text-[14px]">{a ? `${a.name}${a.service_id ? "" : " · global"}${a.is_active ? "" : " (oculto)"}` : "+ Nuevo add-on"}</summary>
                <form action={saveAddon} className="mt-4 grid gap-3 md:grid-cols-4">
                  <input type="hidden" name="service_id" value={s.id} />
                  {a && <input type="hidden" name="addon_id" value={a.id} />}
                  <Input label="Nombre" name="name" defaultValue={a?.name} required className="md:col-span-2" />
                  <label className="block"><span className="field-label">Unidad</span>
                    <select name="unit" defaultValue={a?.unit ?? "flat"} className="field"><option value="flat">Precio fijo</option><option value="per_hour">Por hora</option><option value="per_unit">Por unidad</option></select>
                  </label>
                  <Input label="Orden" name="sort_order" type="number" defaultValue={a?.sort_order ?? 0} />
                  <Input label="Precio USD" name="price_usd" defaultValue={centsToInput(a?.price_usd_cents)} />
                  <Input label="Precio DOP" name="price_dop" defaultValue={centsToInput(a?.price_dop_cents)} />
                  <div className="flex flex-col justify-end gap-1 md:col-span-2">
                    <Checkbox label="Activo" name="is_active" defaultChecked={a?.is_active ?? true} />
                    <Checkbox label="Disponible en todos los servicios" name="global" defaultChecked={a ? !a.service_id : false} />
                  </div>
                  <Textarea label="Descripción" name="description" defaultValue={a?.description} rows={2} className="md:col-span-4" />
                  <div className="md:col-span-4"><SubmitButton variant="ghost">Guardar add-on</SubmitButton></div>
                </form>
                {a && <div className="mt-2"><DeleteChild serviceId={s.id} kind="addon" id={a.id} /></div>}
              </details>
            ))}
          </div>
        </Card>

        <Card title="Preguntas frecuentes">
          <div className="space-y-4">
            {[...(faqs ?? []), null].map((f) => (
              <details key={f?.id ?? "new"} className="border border-black/10 p-4">
                <summary className="cursor-pointer text-[16px] md:text-[14px]">{f ? f.question : "+ Nueva pregunta"}</summary>
                <form action={saveFaq} className="mt-4 grid gap-3">
                  <input type="hidden" name="service_id" value={s.id} />
                  {f && <input type="hidden" name="faq_id" value={f.id} />}
                  <Input label="Pregunta" name="question" defaultValue={f?.question} required />
                  <Textarea label="Respuesta" name="answer" defaultValue={f?.answer} rows={3} />
                  <Input label="Orden" name="sort_order" type="number" defaultValue={f?.sort_order ?? 0} className="max-w-32" />
                  <div><SubmitButton variant="ghost">Guardar pregunta</SubmitButton></div>
                </form>
                {f && <div className="mt-2"><DeleteChild serviceId={s.id} kind="faq" id={f.id} /></div>}
              </details>
            ))}
          </div>
        </Card>

        <Card title="Galería de referencia">
          <div className="mb-4 grid grid-cols-3 gap-3 md:grid-cols-6">
            {media?.map((m) => (
              <div key={m.id}>
                <Media bucket="services" path={m.storage_path} kind={m.kind} className="aspect-[9/16] w-full" />
                <div className="mt-1"><DeleteChild serviceId={s.id} kind="media" id={m.id} /></div>
              </div>
            ))}
          </div>
          <MultiUpload bucket="services" prefix={`services/${s.id}/gallery`} ownerId={s.id} register={registerServiceMedia} />
        </Card>
      </div>
    </>
  );
}

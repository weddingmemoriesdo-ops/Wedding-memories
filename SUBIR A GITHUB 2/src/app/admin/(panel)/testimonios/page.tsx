import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { dbMessage, flash } from "@/lib/flash";
import { Card, Checkbox, Empty, Input, PageHeader, Textarea } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Flash } from "@/components/ui/Flash";

export const metadata = { title: "Testimonios" };

async function saveTestimonial(formData: FormData) {
  "use server";
  const { supabase } = await requireStaff();
  const id = String(formData.get("id") ?? "");
  const row = {
    couple_names: String(formData.get("couple_names") ?? "").trim(),
    quote: String(formData.get("quote") ?? "").trim(),
    project_id: String(formData.get("project_id") ?? "") || null,
    is_published: formData.get("is_published") === "on",
    sort_order: Number(formData.get("sort_order") || 0),
  };
  if (!row.couple_names || !row.quote) flash("/admin/testimonios", "error", "Nombre y testimonio son obligatorios.");
  const { error } = id ? await supabase.from("testimonials").update(row).eq("id", id) : await supabase.from("testimonials").insert(row);
  if (error) flash("/admin/testimonios", "error", dbMessage(error));
  revalidatePath("/");
  flash("/admin/testimonios", "ok", "Testimonio guardado.");
}

async function deleteTestimonial(formData: FormData) {
  "use server";
  const { supabase } = await requireStaff();
  await supabase.from("testimonials").delete().eq("id", String(formData.get("id")));
  revalidatePath("/");
  flash("/admin/testimonios", "ok", "Eliminado.");
}

export default async function TestimonialsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { supabase } = await requireStaff();
  const sp = await searchParams;
  const [{ data: items }, { data: projects }] = await Promise.all([
    supabase.from("testimonials").select("*").order("sort_order"),
    supabase.from("portfolio_projects").select("id, couple_names, title").order("created_at", { ascending: false }),
  ]);

  const form = (t?: NonNullable<typeof items>[number]) => (
    <form action={saveTestimonial} className="grid gap-3 md:grid-cols-3">
      {t && <input type="hidden" name="id" value={t.id} />}
      <Input label="Pareja" name="couple_names" defaultValue={t?.couple_names} required />
      <label className="block"><span className="field-label">Proyecto relacionado</span>
        <select name="project_id" defaultValue={t?.project_id ?? ""} className="field"><option value="">Ninguno</option>{projects?.map((p) => <option key={p.id} value={p.id}>{p.couple_names ?? p.title}</option>)}</select>
      </label>
      <Input label="Orden" name="sort_order" type="number" defaultValue={t?.sort_order ?? 0} />
      <Textarea label="Testimonio (texto real enviado por la pareja)" name="quote" defaultValue={t?.quote} rows={3} className="md:col-span-3" />
      <Checkbox label="Publicado" name="is_published" defaultChecked={t?.is_published} />
      <div className="md:col-span-2 md:text-right"><SubmitButton variant="ghost">Guardar</SubmitButton></div>
    </form>
  );

  return (
    <>
      <PageHeader title="Testimonios" description="Se muestran en el Home. Publica solo testimonios reales, con permiso de la pareja." />
      <Flash ok={sp.ok} error={sp.error} />
      <div className="space-y-4">
        <Card title="Nuevo testimonio">{form()}</Card>
        {items?.length ? items.map((t) => (
          <Card key={t.id} title={t.couple_names} action={
            <form action={deleteTestimonial}><input type="hidden" name="id" value={t.id} /><SubmitButton variant="danger" confirm="¿Eliminar?">Eliminar</SubmitButton></form>
          }>{form(t)}</Card>
        )) : <Empty>Sin testimonios todavía.</Empty>}
      </div>
    </>
  );
}

import { requireStaff } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { Empty, PageHeader, RowLink, Table } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Flash } from "@/components/ui/Flash";
import { createProject, saveCategory } from "./actions";

export const metadata = { title: "Portfolio" };

export default async function PortfolioAdminPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { supabase } = await requireStaff();
  const sp = await searchParams;
  let [{ data: projects, error: listError }, { data: categories }] = await Promise.all([
    supabase.from("portfolio_projects").select("id, slug, title, couple_names, event_date, is_published, is_featured, portfolio_media(id), portfolio_categories(name)").order("sort_order").order("created_at", { ascending: false }),
    supabase.from("portfolio_categories").select("id, name").order("sort_order"),
  ]);

  if (listError) {
    console.error("[portfolio:list]", listError);
    const r2 = await supabase.from("portfolio_projects").select("id, slug, title, couple_names, event_date, is_published, is_featured").order("sort_order").order("created_at", { ascending: false });
    projects = (r2.data ?? []).map((x) => ({ ...x, portfolio_media: [], portfolio_categories: null })) as unknown as typeof projects;
  }

  return (
    <>
      <PageHeader title="Portfolio" description="Cada boda es un proyecto con su propia página y enlace para compartir." />
      <Flash ok={sp.ok} error={sp.error} />
      {listError && <p className="mb-4 bg-beige px-4 py-2 text-[13px] text-black/65">Aviso técnico (la lista se muestra igual): {listError.code} {listError.message}</p>}
      <div className="mb-6 flex flex-wrap gap-6">
        <form action={createProject} className="flex gap-2">
          <input name="title" placeholder="Ej. Daniela & Daniel" required className="field w-64 py-2" />
          <SubmitButton>Nuevo proyecto</SubmitButton>
        </form>
        <form action={saveCategory} className="flex gap-2">
          <input name="name" placeholder="Nueva categoría" required className="field w-48 py-2" />
          <SubmitButton variant="ghost">Agregar</SubmitButton>
        </form>
        <p className="self-center text-[16px] md:text-[13px] text-black/65">Categorías: {categories?.map((c) => c.name).join(", ") || "ninguna"}</p>
      </div>
      {projects?.length ? (
        <Table head={["Proyecto", "Fecha", "Categoría", "Medios", "Estado"]}>
          {projects.map((pr) => (
            <tr key={pr.id}>
              <td className="px-4 py-3"><RowLink href={`/admin/portfolio/${pr.id}`}>{pr.couple_names ?? pr.title}</RowLink><span className="block text-[12px] text-black/65">/portfolio/{pr.slug}</span></td>
              <td className="px-4 py-3">{formatDate(pr.event_date, "short")}</td>
              <td className="px-4 py-3">{(pr.portfolio_categories as unknown as { name: string } | null)?.name ?? "—"}</td>
              <td className="px-4 py-3">{(pr.portfolio_media as unknown[]).length}</td>
              <td className="px-4 py-3">{pr.is_published ? `Publicado${pr.is_featured ? " · destacado" : ""}` : <span className="text-black/65">Borrador</span>}</td>
            </tr>
          ))}
        </Table>
      ) : <Empty>Aún no hay proyectos. Crea el primero con el nombre de la pareja.</Empty>}
    </>
  );
}

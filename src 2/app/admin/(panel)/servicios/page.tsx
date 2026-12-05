import { requireStaff } from "@/lib/auth";
import { Empty, PageHeader, RowLink, Table } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Flash } from "@/components/ui/Flash";
import { createService } from "./actions";

export const metadata = { title: "Servicios" };

export default async function ServicesAdminPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { supabase } = await requireStaff();
  const sp = await searchParams;
  const { data: services } = await supabase.from("services").select("id, slug, name, is_active, show_prices, sort_order, service_packages(id)").order("sort_order");

  return (
    <>
      <PageHeader title="Servicios" description="Catálogo público: servicios, paquetes, add-ons y preguntas frecuentes." />
      <Flash error={sp.error} />
      <form action={createService} className="mb-6 flex gap-2">
        <input name="name" placeholder="Nombre del nuevo servicio" required className="field max-w-sm py-2" />
        <SubmitButton>Crear</SubmitButton>
      </form>
      {services?.length ? (
        <Table head={["Orden", "Servicio", "Paquetes", "Precios", "Estado"]}>
          {services.map((s) => (
            <tr key={s.id}>
              <td className="px-4 py-3 text-black/65">{s.sort_order}</td>
              <td className="px-4 py-3"><RowLink href={`/admin/servicios/${s.id}`}>{s.name}</RowLink><span className="block text-[12px] text-black/65">/servicios/{s.slug}</span></td>
              <td className="px-4 py-3">{(s.service_packages as unknown[]).length}</td>
              <td className="px-4 py-3">{s.show_prices ? "Visibles" : "Ocultos"}</td>
              <td className="px-4 py-3">{s.is_active ? "Publicado" : <span className="text-black/65">Borrador</span>}</td>
            </tr>
          ))}
        </Table>
      ) : <Empty>No hay servicios.</Empty>}
    </>
  );
}

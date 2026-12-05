import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { Empty, PageHeader, RowLink, Table } from "@/components/admin/ui";

export const metadata = { title: "Clientes" };

export default async function CouplesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { supabase } = await requireStaff();
  const { q } = await searchParams;
  let query = supabase.from("couples").select("id, slug, partner_one_name, partner_two_name, email, wedding_date, city, portal_enabled, bookings(status)").order("wedding_date", { ascending: true, nullsFirst: false });
  if (q) {
    const t = q.replace(/[%,()]/g, " ").trim();
    query = query.or(`partner_one_name.ilike.%${t}%,partner_two_name.ilike.%${t}%,email.ilike.%${t}%`);
  }
  const { data: couples } = await query;

  return (
    <>
      <PageHeader title="Clientes" action={<Link href="/admin/clientes/nuevo" className="btn-primary px-5 py-2.5">Nuevo cliente</Link>} />
      <form className="mb-6"><input name="q" defaultValue={q} placeholder="Buscar" className="field w-64 py-1.5" /></form>
      {couples?.length ? (
        <Table head={["Pareja", "Boda", "Reservas", "Portal"]}>
          {couples.map((c) => (
            <tr key={c.id}>
              <td className="px-4 py-3"><RowLink href={`/admin/clientes/${c.id}`}>{c.partner_one_name} & {c.partner_two_name}</RowLink><span className="block text-[12px] text-black/65">{c.email}</span></td>
              <td className="px-4 py-3">{formatDate(c.wedding_date, "short")}<span className="block text-[12px] text-black/65">{c.city}</span></td>
              <td className="px-4 py-3">{(c.bookings as { status: string }[]).length}</td>
              <td className="px-4 py-3">{c.portal_enabled ? "Activo" : "—"}</td>
            </tr>
          ))}
        </Table>
      ) : <Empty>Aún no hay clientes.</Empty>}
    </>
  );
}

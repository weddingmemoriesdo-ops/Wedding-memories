import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/dates";
import { inquiryStatusLabel } from "@/lib/labels";
import { Empty, PageHeader, RowLink, StatusBadge, Table } from "@/components/admin/ui";

export const metadata = { title: "Leads" };

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ estado?: string; q?: string }> }) {
  const { supabase } = await requireStaff();
  const { estado, q } = await searchParams;

  let query = supabase
    .from("inquiries")
    .select("id, partner_one_name, partner_two_name, email, wedding_date, city, status, created_at, services(name)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (estado && inquiryStatusLabel[estado]) query = query.eq("status", estado);
  else query = query.neq("status", "spam");
  if (q) {
    const term = q.replace(/[%,()]/g, " ").trim();
    query = query.or(`partner_one_name.ilike.%${term}%,partner_two_name.ilike.%${term}%,email.ilike.%${term}%`);
  }
  let { data: leads, error: listError } = await query;
  if (listError) {
    // Plan B: sin el nombre del servicio, para que la lista nunca quede vacía por un fallo de unión.
    console.error("[leads:list]", listError);
    let q2 = supabase.from("inquiries").select("id, partner_one_name, partner_two_name, email, wedding_date, city, status, created_at").order("created_at", { ascending: false }).limit(200);
    if (estado && inquiryStatusLabel[estado]) q2 = q2.eq("status", estado); else q2 = q2.neq("status", "spam");
    const r2 = await q2;
    leads = (r2.data ?? []).map((l) => ({ ...l, services: null })) as unknown as typeof leads;
  }

  return (
    <>
      <PageHeader title="Leads" description="Solicitudes recibidas desde el formulario de pre-reserva." />
      {listError && <p className="mb-4 bg-beige px-4 py-2 text-[13px] text-black/65">Aviso técnico (la lista se muestra igual): {listError.code} {listError.message}</p>}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Link href="/admin/leads" className={`px-3 py-1.5 text-[16px] md:text-[13px] ${!estado ? "bg-black text-white" : "bg-beige"}`}>Activas</Link>
        {Object.entries(inquiryStatusLabel).map(([k, v]) => (
          <Link key={k} href={`/admin/leads?estado=${k}`} className={`px-3 py-1.5 text-[16px] md:text-[13px] ${estado === k ? "bg-black text-white" : "bg-beige"}`}>{v}</Link>
        ))}
        <form className="ml-auto">
          {estado && <input type="hidden" name="estado" value={estado} />}
          <input name="q" defaultValue={q} placeholder="Buscar nombre o email" className="field w-60 py-1.5" />
        </form>
      </div>
      {leads?.length ? (
        <Table head={["Pareja", "Boda", "Servicio", "Recibida", "Estado"]}>
          {leads.map((l) => (
            <tr key={l.id}>
              <td className="px-4 py-3">
                <RowLink href={`/admin/leads/${l.id}`}>{l.partner_one_name} & {l.partner_two_name}</RowLink>
                <span className="block text-[12px] text-black/65">{l.email}</span>
              </td>
              <td className="px-4 py-3">{formatDate(l.wedding_date, "short")}<span className="block text-[12px] text-black/65">{l.city}</span></td>
              <td className="px-4 py-3">{(l.services as unknown as { name: string } | null)?.name ?? "—"}</td>
              <td className="px-4 py-3 text-black/65">{formatDateTime(l.created_at)}</td>
              <td className="px-4 py-3"><StatusBadge status={l.status} kind="inquiry" /></td>
            </tr>
          ))}
        </Table>
      ) : <Empty>No hay solicitudes con este filtro.</Empty>}
    </>
  );
}

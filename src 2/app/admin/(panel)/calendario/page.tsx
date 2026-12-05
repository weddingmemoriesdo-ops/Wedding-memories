import Link from "next/link";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { dbMessage, flash } from "@/lib/flash";
import { todayISO } from "@/lib/dates";
import { PageHeader } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Flash } from "@/components/ui/Flash";

export const metadata = { title: "Calendario" };

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const TZ = "America/Santo_Domingo";

async function blockDate(formData: FormData) {
  "use server";
  const { supabase, profile } = await requireStaff();
  const date = String(formData.get("date"));
  const back = `/admin/calendario?mes=${date.slice(0, 7)}`;
  const kind = formData.get("kind") === "booked" ? "booked" : "blocked";
  const { error } = await supabase.from("blocked_dates").upsert({ date, kind, reason: String(formData.get("reason") ?? "").trim() || null, created_by: profile.id }, { onConflict: "date" });
  if (error) flash(back, "error", dbMessage(error));
  revalidatePath("/admin/calendario");
  revalidatePath("/disponibilidad");
  flash(back, "ok", kind === "booked" ? "Boda marcada en el calendario." : "Fecha bloqueada.");
}

async function unblockDate(formData: FormData) {
  "use server";
  const { supabase } = await requireStaff();
  const date = String(formData.get("date"));
  await supabase.from("blocked_dates").delete().eq("date", date);
  revalidatePath("/admin/calendario");
  revalidatePath("/disponibilidad");
  flash(`/admin/calendario?mes=${date.slice(0, 7)}`, "ok", "Fecha liberada.");
}

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ mes?: string; ok?: string; error?: string }> }) {
  const { supabase } = await requireStaff();
  const sp = await searchParams;
  const month = /^\d{4}-\d{2}$/.test(sp.mes ?? "") ? sp.mes! : todayISO().slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const first = `${month}-01`;
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const last = `${month}-${String(daysInMonth).padStart(2, "0")}`;
  const offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // lunes primero
  const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;

  const [{ data: bookings }, { data: meetings }, { data: blocked }] = await Promise.all([
    supabase.from("bookings").select("id, event_date, status, couples(partner_one_name, partner_two_name)").gte("event_date", first).lte("event_date", last).not("status", "in", "(cancelled,rejected)"),
    supabase.from("meetings").select("id, start_at, attendee_name, attendee_email, inquiry_id").neq("status", "cancelled").gte("start_at", `${first}T00:00:00-04:00`).lte("start_at", `${last}T23:59:59-04:00`).order("start_at"),
    supabase.from("blocked_dates").select("date, reason, kind").gte("date", first).lte("date", last),
  ]);

  const localDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(iso));
  const localTime = (iso: string) => new Intl.DateTimeFormat("es-DO", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(new Date(iso));
  const today = todayISO();

  const cells = Array.from({ length: offset + daysInMonth }, (_, i) => (i < offset ? null : `${month}-${String(i - offset + 1).padStart(2, "0")}`));

  return (
    <>
      <PageHeader
        title="Calendario"
        description="Bodas, llamadas de Cal.com y días bloqueados."
        action={
          <div className="flex items-center gap-4 text-[16px] md:text-[14px]">
            <Link href={`/admin/calendario?mes=${prev}`} aria-label="Mes anterior">←</Link>
            <span className="font-serif text-[22px] capitalize">{MONTHS[m - 1]} {y}</span>
            <Link href={`/admin/calendario?mes=${next}`} aria-label="Mes siguiente">→</Link>
          </div>
        }
      />
      <Flash ok={sp.ok} error={sp.error} />

      <div className="grid grid-cols-7 border-l border-t border-black/10 text-[12px]">
        {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => <div key={d} className="label border-b border-r border-black/10 bg-beige/50 px-2 py-2">{d}</div>)}
        {cells.map((date, i) => {
          if (!date) return <div key={`e${i}`} className="min-h-24 border-b border-r border-black/10 bg-beige/20" />;
          const dayBookings = bookings?.filter((b) => b.event_date === date) ?? [];
          const dayMeetings = meetings?.filter((mt) => localDay(mt.start_at) === date) ?? [];
          const block = blocked?.find((b) => b.date === date);
          return (
            <div key={date} className={`min-h-24 space-y-1 border-b border-r border-black/10 p-1.5 ${block?.kind === "booked" ? "bg-white/50" : block ? "bg-black/5" : "bg-white/50"}`}>
              <div className={`text-right ${date === today ? "font-semibold text-wine" : "text-black/65"}`}>{Number(date.slice(8))}</div>
              {block?.kind === "booked" && <div className="truncate bg-wine px-1.5 py-0.5 text-white" title={block.reason ?? ""}>Boda{block.reason ? `: ${block.reason}` : ""}</div>}
              {block && block.kind !== "booked" && <div className="truncate text-[11px] text-black/65" title={block.reason ?? ""}>Bloqueado{block.reason ? `: ${block.reason}` : ""}</div>}
              {dayBookings.map((b) => {
                const c = b.couples as unknown as { partner_one_name: string; partner_two_name: string } | null;
                const tone = b.status === "confirmed" || b.status === "completed" ? "bg-black text-white" : b.status === "pre_reserved" ? "border border-black" : "bg-beige";
                return <Link key={b.id} href={`/admin/reservas/${b.id}`} className={`block truncate px-1.5 py-0.5 ${tone}`}>{c?.partner_one_name} & {c?.partner_two_name}</Link>;
              })}
              {dayMeetings.map((mt) => (
                <Link key={mt.id} href={mt.inquiry_id ? `/admin/leads/${mt.inquiry_id}` : "/admin/calendario"} className="block truncate text-[11px] text-wine">
                  {localTime(mt.start_at)} · {mt.attendee_name ?? mt.attendee_email}
                </Link>
              ))}
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-[16px] md:text-[12px] text-black/65">Vino: boda marcada a mano · Negro: reserva confirmada · Borde: pre-reservada · Beige: en revisión o cotizada (no ocupa la fecha) · Texto vino: llamada. En la página pública Disponibilidad solo se ve "Boda reservada" o "No disponible", nunca nombres ni notas.</p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <form action={blockDate} className="flex flex-wrap items-end gap-2">
          <label><span className="field-label">Fecha</span><input type="date" name="date" required className="field py-2" /></label>
          <label><span className="field-label">Marcar como</span>
            <select name="kind" defaultValue="booked" className="field py-2"><option value="booked">Boda reservada</option><option value="blocked">No disponible (vacaciones, etc.)</option></select>
          </label>
          <label className="min-w-48 flex-1"><span className="field-label">Nota (solo el equipo)</span><input name="reason" placeholder="Ej. Boda de Amy & Junior" className="field py-2" /></label>
          <SubmitButton variant="ghost">Guardar</SubmitButton>
        </form>
        {blocked && blocked.length > 0 && (
          <ul className="space-y-1 text-[16px] md:text-[13px]">
            {blocked.map((b) => (
              <li key={b.date} className="flex items-center justify-between gap-2">
                <span>{b.date} · {b.kind === "booked" ? <strong className="text-wine">Boda</strong> : "No disponible"} {b.reason && <span className="text-black/65">· {b.reason}</span>}</span>
                <form action={unblockDate}><input type="hidden" name="date" value={b.date} /><button className="min-h-11 text-black/65 underline md:min-h-0">Quitar</button></form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { createPublicClient } from "@/lib/supabase/public";
import { todayISO } from "@/lib/dates";
import { AvailabilityCalendar, type DayState } from "./AvailabilityCalendar";

// Se actualiza sola: cada minuto vuelve a leer reservas y fechas bloqueadas.
export const revalidate = 60;
export const metadata: Metadata = {
  title: "Disponibilidad",
  description: "Consulta qué fechas tiene libres Wedding Memories y solicita la tuya.",
};

const MONTHS_AHEAD = 24;

function addMonths(iso: string, n: number) {
  const [y, m] = iso.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 10);
}

export default async function AvailabilityPage() {
  const today = todayISO();
  const from = today.slice(0, 8) + "01";
  const to = addMonths(from, MONTHS_AHEAD);
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("public_availability", { p_from: from, p_to: to });

  const states: Record<string, DayState> = {};
  for (const r of (data ?? []) as { day: string; state: DayState }[]) states[r.day] = r.state;

  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-24 pt-32 md:px-8 md:pt-44">
      <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <p className="label mb-6 text-wine">Calendario</p>
          <h1 className="display text-[56px] leading-[0.9] md:text-[112px]">
            Fechas <em>disponibles</em>
          </h1>
        </div>
        <p className="max-w-md text-[16px] leading-relaxed text-black/70 lg:col-span-4 lg:col-start-9">
          Los días marcados ya tienen boda. Elige una fecha libre y envíanos tu solicitud: la fecha queda
          apartada cuando aprobamos la cotización y recibimos el anticipo.
        </p>
      </div>

      {error ? (
        <p role="alert" className="mt-16 border-l-2 border-danger pl-4 text-[16px] md:text-[15px]">
          No pudimos cargar el calendario en este momento. Escríbenos y te confirmamos la fecha.
        </p>
      ) : (
        <AvailabilityCalendar today={today} from={from} monthsAhead={MONTHS_AHEAD} states={states} />
      )}

      <div className="mt-20 flex flex-wrap items-center gap-6 border-t border-black/15 pt-10">
        <p className="font-serif text-[26px] italic">¿Tu fecha no aparece libre?</p>
        <Link href="/agendar" className="btn-ghost">Hablemos</Link>
      </div>
    </div>
  );
}

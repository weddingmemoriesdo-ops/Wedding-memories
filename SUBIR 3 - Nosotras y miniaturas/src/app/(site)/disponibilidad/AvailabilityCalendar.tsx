"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type DayState = "booked" | "limited" | "blocked";

const WEEK = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const LABEL: Record<DayState | "free" | "past", string> = {
  free: "Disponible",
  limited: "Queda un cupo",
  booked: "Boda reservada",
  blocked: "No disponible",
  past: "Fecha pasada",
};

const monthName = (y: number, m: number) =>
  new Intl.DateTimeFormat("es-DO", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(y, m, 1)));
const longDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("es-DO", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(y, m - 1, d, 12)));
};
const iso = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

export function AvailabilityCalendar({ today, from, monthsAhead, states }: {
  today: string; from: string; monthsAhead: number; states: Record<string, DayState>;
}) {
  const [y0, m0] = from.split("-").map(Number);
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);

  const months = useMemo(() => [0, 1].map((k) => {
    const dt = new Date(Date.UTC(y0, m0 - 1 + offset + k, 1));
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() };
  }), [y0, m0, offset]);

  const stateOf = (d: string): DayState | "free" | "past" => (d < today ? "past" : states[d] ?? "free");
  const sel = selected ? stateOf(selected) : null;
  const canPick = (s: string) => s === "free" || s === "limited";

  return (
    <section aria-label="Calendario de disponibilidad" className="mt-16 md:mt-24">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-6">
        <ul className="flex flex-wrap gap-x-8 gap-y-3 text-[11px] uppercase tracking-[0.18em]">
          <li className="flex items-center gap-3"><span aria-hidden className="h-4 w-4 border border-black/40 bg-white" />Disponible</li>
          <li className="flex items-center gap-3"><span aria-hidden className="h-4 w-4 bg-wine" />Boda reservada</li>
          {Object.values(states).includes("limited") && (
            <li className="flex items-center gap-3"><span aria-hidden className="h-4 w-4 border-2 border-wine bg-white" />Queda un cupo</li>
          )}
          <li className="flex items-center gap-3"><span aria-hidden className="h-4 w-4 bg-beige" />No disponible</li>
        </ul>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setOffset((o) => Math.max(0, o - 1))} disabled={offset === 0}
            className="h-11 w-11 border border-black text-[18px] disabled:opacity-25" aria-label="Mes anterior">←</button>
          <button type="button" onClick={() => setOffset((o) => Math.min(monthsAhead - 2, o + 1))} disabled={offset >= monthsAhead - 2}
            className="h-11 w-11 border border-black text-[18px] disabled:opacity-25" aria-label="Mes siguiente">→</button>
        </div>
      </div>

      <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        {months.map(({ y, m }, k) => {
          const first = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
          const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
          const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
          return (
            <div key={`${y}-${m}`} className={k === 1 ? "hidden lg:block" : ""}>
              <h2 className="mb-6 flex items-baseline justify-between border-b border-black pb-4">
                <span className="font-serif text-[44px] capitalize leading-none md:text-[56px]">{monthName(y, m)}</span>
                <span className="font-serif text-[22px] italic text-black/60">{y}</span>
              </h2>
              <div role="grid" aria-label={`${monthName(y, m)} ${y}`} className="-mx-5 grid grid-cols-7 gap-px bg-black/10 sm:mx-0">
                {WEEK.map((w) => (
                  <div key={w} role="columnheader" className="bg-white pb-3 text-center text-[10px] uppercase tracking-[0.18em] text-black/55">{w}</div>
                ))}
                {cells.map((d, i) => {
                  if (d === null) return <div key={`e${i}`} className="bg-white" aria-hidden />;
                  const key = iso(y, m, d);
                  const s = stateOf(key);
                  const isSel = key === selected;
                  const tone =
                    s === "booked" ? "bg-wine text-white" :
                    s === "limited" ? "bg-white text-wine shadow-[inset_0_0_0_2px_var(--color-wine)] hover:bg-wine hover:text-white" :
                    s === "blocked" ? "bg-beige text-black/35 line-through" :
                    s === "past" ? "bg-white text-black/20" :
                    "bg-white text-black hover:bg-black hover:text-white";
                  return (
                    <button
                      key={key} type="button" role="gridcell"
                      onClick={() => setSelected(key)}
                      disabled={s === "past"}
                      aria-pressed={isSel}
                      aria-label={`${longDate(key)}: ${LABEL[s]}`}
                      className={`relative aspect-square text-left transition-colors duration-200 ${tone} ${isSel ? "outline outline-2 -outline-offset-2 outline-black" : ""}`}
                    >
                      <span className={`absolute left-2 top-1.5 font-serif text-[18px] md:left-3 md:top-2 md:text-[24px] ${key === today ? "underline underline-offset-4" : ""}`}>{d}</span>
                      {s === "booked" && <span className="absolute bottom-1.5 left-2 hidden text-[9px] uppercase tracking-[0.16em] md:left-3 md:block">Boda</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div aria-live="polite" className="mt-12 min-h-[96px] border-t border-black/15 pt-8">
        {selected && sel && (
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-black/55">{LABEL[sel]}</p>
              <p className="mt-2 font-serif text-[30px] first-letter:uppercase md:text-[40px]">{longDate(selected)}</p>
            </div>
            {canPick(sel) ? (
              <Link href={`/reservar?fecha=${selected}`} className="btn bg-wine text-white hover:bg-black">Solicitar esta fecha</Link>
            ) : (
              <p className="max-w-sm text-[16px] md:text-[14px] text-black/65">Esta fecha ya no está libre. Prueba otro día o escríbenos si tu fecha es flexible.</p>
            )}
          </div>
        )}
        {!selected && <p className="text-[16px] md:text-[14px] text-black/55">Toca un día para ver su estado.</p>}
      </div>
    </section>
  );
}

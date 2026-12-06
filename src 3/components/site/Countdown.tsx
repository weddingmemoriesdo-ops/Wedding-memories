"use client";

import { useEffect, useState } from "react";

/** Cuenta regresiva hasta la fecha de la boda (mediodía en Santo Domingo). */
export function Countdown({ date }: { date: string }) {
  const target = new Date(`${date}T12:00:00-04:00`).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  if (now == null) return <div className="h-[72px]" />;
  const diff = Math.max(0, target - now);
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  if (diff === 0) return <p className="display text-[40px]">¡Hoy es el día!</p>;
  return (
    <div className="flex items-end gap-6 md:gap-10" aria-live="polite">
      <div>
        <p className="font-serif text-[clamp(72px,26vw,104px)] leading-[0.8] tracking-[-0.04em] md:text-[168px]">{days}</p>
        <p className="mt-3 text-[11px] uppercase tracking-[0.2em]">días</p>
      </div>
      {[[hours, "horas"], [minutes, "min"]].map(([v, l]) => (
        <div key={l as string}>
          <p className="font-serif text-[44px] leading-[0.8] md:text-[64px]">{v}</p>
          <p className="mt-3 text-[11px] uppercase tracking-[0.2em]">{l}</p>
        </div>
      ))}
    </div>
  );
}

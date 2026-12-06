"use client";

import Script from "next/script";
import { startTransition, useActionState, useMemo, useRef, useState } from "react";
import { formatMoney } from "@/lib/money";
import { submitInquiry, type InquiryState } from "./actions";

type Pkg = { id: string; name: string; hours: number | null; price_dop_cents: number | null; price_usd_cents: number | null };
type Addon = { id: string; name: string; description: string | null; unit: string; price_dop_cents: number | null; price_usd_cents: number | null };
export type CatalogService = { id: string; slug: string; name: string; tagline: string | null; showPrices: boolean; packages: Pkg[]; addons: Addon[] };

const STEPS = ["La pareja", "La boda", "El servicio", "Contacto"] as const;

const STEP_FIELDS: string[][] = [
  ["partner_one_name", "partner_two_name"],
  ["wedding_date", "venue", "city", "country", "event_type", "coverage_start", "coverage_end", "estimated_hours"],
  ["service_id", "package_id", "addon_ids", "budget_range", "preferred_currency"],
  ["email", "whatsapp", "message", "consent"],
];

function Field({ label, name, error, hint, children }: { label: string; name: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block" htmlFor={name}>
      <span className="mb-3 block text-[13px] uppercase tracking-[0.14em] text-black/65">{label}</span>
      {children}
      {hint && !error && <span className="mt-2 block text-[16px] md:text-[13px] text-black/65">{hint}</span>}
      {error && <span className="mt-2 block text-[16px] md:text-[13px] text-danger" role="alert">{error}</span>}
    </label>
  );
}

const inputCls =
  "w-full border-0 border-b border-black/25 bg-transparent px-0 py-3 font-serif text-[26px] outline-none transition-colors placeholder:text-black/40 focus:border-black md:text-[32px]";

export function BookingForm({ catalog, initialServiceId, initialPackageId, initialDate, turnstileSiteKey }: {
  catalog: CatalogService[];
  initialServiceId?: string;
  initialPackageId?: string;
  initialDate?: string;
  turnstileSiteKey: string | null;
}) {
  const [state, action, pending] = useActionState<InquiryState, FormData>(submitInquiry, {});
  const [step, setStep] = useState(0);
  const [serviceId, setServiceId] = useState(initialServiceId ?? "");
  const [packageId, setPackageId] = useState(initialPackageId ?? "");
  const [currency, setCurrency] = useState<"USD" | "DOP">("USD");
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});
  const formRef = useRef<HTMLFormElement>(null);

  const service = useMemo(() => catalog.find((s) => s.id === serviceId), [catalog, serviceId]);
  const errors = { ...localErrors, ...(state.fieldErrors ?? {}) };
  const minDate = new Date().toISOString().slice(0, 10);

  // Si el servidor devuelve errores, saltar al primer paso con error
  const serverErrorStep = state.fieldErrors ? STEP_FIELDS.findIndex((f) => f.some((n) => state.fieldErrors?.[n])) : -1;
  const [lastServerState, setLastServerState] = useState(state);
  if (state !== lastServerState) {
    setLastServerState(state);
    if (serverErrorStep >= 0) setStep(serverErrorStep);
  }

  function validateStep(i: number) {
    const form = formRef.current;
    if (!form) return true;
    const next: Record<string, string> = {};
    let first: HTMLElement | null = null;
    for (const name of STEP_FIELDS[i]) {
      const el = form.elements.namedItem(name) as HTMLInputElement | null;
      if (!el || !("checkValidity" in el) || el.checkValidity()) continue;
      const v = el.validity;
      next[name] =
        v.valueMissing ? "Este campo es obligatorio." :
        v.badInput ? (el.type === "time" ? "Completa la hora (ej. 3:00 PM) o déjala vacía." : el.type === "date" ? "Elige una fecha completa." : "Revisa este dato.") :
        v.rangeUnderflow && el.type === "date" ? "Elige una fecha a partir de hoy." :
        v.rangeUnderflow || v.rangeOverflow ? `Usa un número entre ${el.min} y ${el.max}.` :
        v.stepMismatch ? "Usa horas enteras o medias (ej. 6 o 6.5)." :
        v.typeMismatch ? "Revisa el formato." :
        el.validationMessage || "Revisa este campo.";
      first ??= el;
    }
    setLocalErrors(next);
    if (first) { first.scrollIntoView({ behavior: "smooth", block: "center" }); first.focus({ preventScroll: true }); }
    return Object.keys(next).length === 0;
  }

  const price = (dop: number | null, usd: number | null) => {
    if (!service?.showPrices) return null;
    const c = currency === "USD" ? usd : dop;
    return c != null ? formatMoney(c, currency) : null;
  };

  return (
    <form ref={formRef} noValidate className="mt-16"
      onSubmit={(e) => {
        // Enviamos a mano para que el formulario NO se vacíe si el servidor devuelve un error.
        e.preventDefault();
        if (step < STEPS.length - 1 || !validateStep(3)) return;
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}>
      {/* Progreso */}
      <div className="mb-14">
        <div className="flex justify-between text-[11px] uppercase tracking-[0.18em]">
          {STEPS.map((s, i) => (
            <span key={s} className={i <= step ? "text-black" : "text-black/50"}>
              <span className="hidden sm:inline">{s}</span>
              <span className="sm:hidden">{i + 1}</span>
            </span>
          ))}
        </div>
        <div className="mt-3 h-px bg-black/15">
          <div className="h-px bg-black transition-all duration-700" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
      </div>

      {/* Trampa para bots (oculta a personas y lectores de pantalla) */}
      <div className="absolute -left-[9999px]" aria-hidden>
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      {/* Paso 1 */}
      <fieldset hidden={step !== 0} className="space-y-12">
        <legend className="display mb-10 text-[34px]">¿Cómo se llaman?</legend>
        <div className="grid gap-12 md:grid-cols-2">
          <Field label="Nombre de la novia" name="partner_one_name" error={errors.partner_one_name}>
            <input id="partner_one_name" name="partner_one_name" required minLength={2} maxLength={80} autoComplete="off" className={inputCls} placeholder="Daniela" />
          </Field>
          <Field label="Nombre del novio" name="partner_two_name" error={errors.partner_two_name}>
            <input id="partner_two_name" name="partner_two_name" required minLength={2} maxLength={80} autoComplete="off" className={inputCls} placeholder="Daniel" />
          </Field>
        </div>
      </fieldset>

      {/* Paso 2 */}
      <fieldset hidden={step !== 1} className="space-y-12">
        <legend className="display mb-10 text-[34px]">La boda</legend>
        <div className="grid gap-12 md:grid-cols-2">
          <Field label="Fecha de la boda" name="wedding_date" error={errors.wedding_date}>
            <input id="wedding_date" name="wedding_date" type="date" required min={minDate} defaultValue={initialDate && initialDate >= minDate ? initialDate : undefined} className={inputCls} />
          </Field>
          <Field label="Tipo de evento" name="event_type" error={errors.event_type}>
            <select id="event_type" name="event_type" className={inputCls} defaultValue="wedding">
              <option value="wedding">Boda</option>
              <option value="destination">Destination wedding</option>
              <option value="civil">Boda civil</option>
              <option value="engagement">Compromiso / pedida</option>
              <option value="other">Otro evento</option>
            </select>
          </Field>
          <Field label="Lugar de celebración" name="venue" error={errors.venue}>
            <input id="venue" name="venue" maxLength={160} className={inputCls} placeholder="Venue u hotel" />
          </Field>
          <div className="grid grid-cols-2 gap-6">
            <Field label="Ciudad" name="city" error={errors.city}><input id="city" name="city" maxLength={80} className={inputCls} placeholder="Punta Cana" /></Field>
            <Field label="País" name="country" error={errors.country}><input id="country" name="country" maxLength={80} className={inputCls} defaultValue="República Dominicana" /></Field>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <Field label="Cobertura desde" name="coverage_start" error={errors.coverage_start}><input id="coverage_start" name="coverage_start" type="time" className={inputCls} /></Field>
            <Field label="Hasta" name="coverage_end" error={errors.coverage_end}><input id="coverage_end" name="coverage_end" type="time" className={inputCls} /></Field>
          </div>
          <Field label="Horas estimadas" name="estimated_hours" error={errors.estimated_hours} hint="Aproximado, lo ajustamos juntos.">
            <input id="estimated_hours" name="estimated_hours" type="number" min={1} max={24} step={0.5} className={inputCls} placeholder="8" />
          </Field>
        </div>
      </fieldset>

      {/* Paso 3 */}
      <fieldset hidden={step !== 2}>
        <legend className="display mb-10 text-[34px]">¿Qué les interesa?</legend>
        <input type="hidden" name="service_id" value={serviceId} />
        <input type="hidden" name="package_id" value={packageId} />
        {catalog.length === 0 ? (
          <p className="text-black/65">Cuéntanos en el último paso qué tienes en mente.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {catalog.map((s) => (
              <button
                type="button"
                key={s.id}
                onClick={() => { setServiceId(s.id === serviceId ? "" : s.id); setPackageId(""); }}
                aria-pressed={s.id === serviceId}
                className={`border p-6 text-left transition-colors ${s.id === serviceId ? "border-black bg-black text-white" : "border-black/15 hover:border-black/50"}`}
              >
                <span className="display block text-[26px]">{s.name}</span>
                {s.tagline && <span className={`mt-2 block text-[16px] md:text-[14px] ${s.id === serviceId ? "text-white/70" : "text-black/65"}`}>{s.tagline}</span>}
              </button>
            ))}
          </div>
        )}

        {service && service.packages.length > 0 && (
          <div className="mt-12">
            <p className="mb-4 text-[13px] uppercase tracking-[0.14em] text-black/65">Paquete</p>
            <div className="grid gap-3 md:grid-cols-3">
              {service.packages.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => setPackageId(p.id === packageId ? "" : p.id)}
                  aria-pressed={p.id === packageId}
                  className={`border p-5 text-left transition-colors ${p.id === packageId ? "border-wine bg-wine/10" : "border-black/15 hover:border-black/50"}`}
                >
                  <span className="block text-[17px]">{p.name}</span>
                  <span className="mt-1 block text-[16px] md:text-[13px] text-black/65">
                    {[p.hours ? `${p.hours} h` : null, price(p.price_dop_cents, p.price_usd_cents)].filter(Boolean).join(" · ")}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {service && service.addons.length > 0 && (
          <div className="mt-12">
            <p className="mb-4 text-[13px] uppercase tracking-[0.14em] text-black/65">Add-ons</p>
            <div className="grid gap-2 md:grid-cols-2">
              {service.addons.map((a) => (
                <label key={a.id} className="flex cursor-pointer items-start gap-3 border border-black/15 p-4 has-[:checked]:border-black">
                  <input type="checkbox" name="addon_ids" value={a.id} className="mt-1 accent-[#962020]" />
                  <span>
                    <span className="block text-[16px] md:text-[15px]">{a.name}</span>
                    <span className="block text-[16px] md:text-[13px] text-black/65">
                      {[a.description, price(a.price_dop_cents, a.price_usd_cents)].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="mt-12 grid gap-12 md:grid-cols-2">
          <Field label="Moneda preferida" name="preferred_currency">
            <select id="preferred_currency" name="preferred_currency" value={currency} onChange={(e) => setCurrency(e.target.value as "USD" | "DOP")} className={inputCls}>
              <option value="USD">USD — dólares</option>
              <option value="DOP">DOP — pesos dominicanos</option>
            </select>
          </Field>
          <Field label="Presupuesto aproximado (opcional)" name="budget_range">
            <input id="budget_range" name="budget_range" maxLength={60} className={inputCls} placeholder="Ej. 1,500 – 2,500" />
          </Field>
        </div>
      </fieldset>

      {/* Paso 4 */}
      <fieldset hidden={step !== 3} className="space-y-12">
        <legend className="display mb-10 text-[34px]">¿Dónde los contactamos?</legend>
        <div className="grid gap-12 md:grid-cols-2">
          <Field label="Correo electrónico" name="email" error={errors.email}>
            <input id="email" name="email" type="email" required autoComplete="email" className={inputCls} placeholder="nombre@email.com" />
          </Field>
          <Field label="WhatsApp" name="whatsapp" error={errors.whatsapp} hint="Con código de país, ej. +1 809 000 0000">
            <input id="whatsapp" name="whatsapp" type="tel" required minLength={7} autoComplete="tel" className={inputCls} placeholder="+1 809 …" />
          </Field>
        </div>
        <Field label="Algo más que debamos saber" name="message">
          <textarea id="message" name="message" rows={4} maxLength={2000} className={`${inputCls} resize-none text-[20px] md:text-[22px]`} placeholder="Estilo, referencias, si ya tienen fotógrafo…" />
        </Field>
        <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2 text-[16px] md:min-h-0 md:py-0 md:text-[15px]">
          <input type="checkbox" name="wants_call" className="mt-1 accent-[#962020]" />
          Me gustaría agendar una llamada después de enviar
        </label>
        <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2 text-[16px] md:min-h-0 md:py-0 md:text-[15px]">
          <input type="checkbox" name="consent" required className="mt-1 accent-[#962020]" />
          <span>
            Autorizo a Wedding Memories a guardar estos datos y contactarme por email o WhatsApp sobre mi solicitud.
            {errors.consent && <span className="mt-1 block text-[16px] md:text-[13px] text-danger">{errors.consent}</span>}
          </span>
        </label>
        {turnstileSiteKey && (
          <>
            <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
            <div className="cf-turnstile" data-sitekey={turnstileSiteKey} data-theme="light" />
          </>
        )}
      </fieldset>

      {state.formError && <p role="alert" className="mt-10 text-[16px] md:text-[15px] text-danger">{state.formError}</p>}
      {Object.keys(localErrors).length > 0 && !state.formError && (
        <p role="alert" className="mt-10 text-[16px] md:text-[15px] text-danger">Revisa los campos marcados en rojo para continuar.</p>
      )}

      <div className="mt-16 flex items-center justify-between gap-4 border-t border-black/15 pt-8">
        <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} className={`label min-h-11 pr-3 text-black ${step === 0 ? "invisible" : ""}`}>
          ← Atrás
        </button>
        {step < STEPS.length - 1 ? (
          <button type="button" className="btn-primary" onClick={() => validateStep(step) && setStep((s) => s + 1)}>
            Continuar
          </button>
        ) : (
          <button type="submit" className="btn-primary" disabled={pending}>
            {pending ? "Enviando…" : "Enviar solicitud"}
          </button>
        )}
      </div>
    </form>
  );
}

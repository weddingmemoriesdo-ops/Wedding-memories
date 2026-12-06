import { z } from "zod";

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().transform((v) => (v ? v : undefined));

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida");
const time = z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("").transform(() => undefined));

export const inquirySchema = z
  .object({
    partner_one_name: z.string().trim().min(2, "Escribe el nombre").max(80),
    partner_two_name: z.string().trim().min(2, "Escribe el nombre").max(80),
    email: z.preprocess((v) => String(v ?? "").replace(/[\s\u200B-\u200D\uFEFF]/g, "").toLowerCase(), z.string().email("Revisa el correo (ej. nombre@gmail.com)").max(160)),
    whatsapp: z.preprocess(
      (v) => String(v ?? "").replace(/[\u200B-\u200D\uFEFF.]/g, "").trim(),
      z.string().min(7, "Escribe el número completo, ej. 809 000 0000").max(24).regex(/^[+\d\s()-]+$/, "Usa solo números, espacios y +"),
    ),
    wedding_date: isoDate,
    venue: optionalText(160),
    city: optionalText(80),
    country: optionalText(80),
    event_type: z.enum(["wedding", "civil", "destination", "engagement", "other"]).default("wedding"),
    service_id: z.string().uuid().optional().or(z.literal("").transform(() => undefined)),
    package_id: z.string().uuid().optional().or(z.literal("").transform(() => undefined)),
    addon_ids: z.array(z.string().uuid()).max(20).default([]),
    coverage_start: time,
    coverage_end: time,
    estimated_hours: z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().min(0).max(24).optional()),
    budget_range: optionalText(60),
    preferred_currency: z.enum(["USD", "DOP"]).default("USD"),
    message: optionalText(2000),
    wants_call: z.boolean().default(false),
    consent: z.literal(true, { errorMap: () => ({ message: "Necesitamos tu autorización para contactarte" }) }),
  })
  .refine((v) => v.wedding_date >= new Date().toISOString().slice(0, 10), {
    path: ["wedding_date"],
    message: "La fecha debe ser futura",
  });

export type InquiryInput = z.infer<typeof inquirySchema>;

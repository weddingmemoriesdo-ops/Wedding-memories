"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { inquirySchema } from "@/lib/validation";
import { emailLayout, sendEmail, teamRecipients } from "@/lib/email";
import { formatDate } from "@/lib/dates";

export type InquiryState = {
  fieldErrors?: Record<string, string>;
  formError?: string;
};

async function verifyTurnstile(token: string | null, ip: string | null) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true; // Turnstile no configurado: siguen activos honeypot y límite por IP.
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
  const data = (await res.json()) as { success: boolean };
  return data.success;
}

export async function submitInquiry(prev: InquiryState, formData: FormData): Promise<InquiryState> {
  try {
    return await handleInquiry(prev, formData);
  } catch (e) {
    // redirect() lanza un error especial que debe seguir su curso
    if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) throw e;
    console.error("[inquiry]", e);
    return { formError: "No pudimos enviar tu solicitud por un problema nuestro. Escríbenos por WhatsApp y lo resolvemos enseguida." };
  }
}

async function handleInquiry(_prev: InquiryState, formData: FormData): Promise<InquiryState> {
  // 1. Bots: campo trampa invisible
  if (String(formData.get("website") ?? "") !== "") redirect("/");

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip");
  const ipHash = ip ? createHash("sha256").update(ip + (process.env.IP_HASH_SALT ?? "")).digest("hex") : null;

  // 2. Captcha (si está configurado)
  if (!(await verifyTurnstile(formData.get("cf-turnstile-response") as string | null, ip))) {
    return { formError: "No pudimos verificar que no eres un robot. Recarga la página e inténtalo de nuevo." };
  }

  const admin = createAdminClient();

  // 3. Límite: 5 solicitudes por hora por IP
  if (ipHash) {
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count } = await admin.from("inquiries").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", since);
    if ((count ?? 0) >= 5) return { formError: "Recibimos varias solicitudes desde tu conexión. Inténtalo más tarde o escríbenos por WhatsApp." };
  }

  // 4. Validación
  const parsed = inquirySchema.safeParse({
    ...Object.fromEntries(formData),
    addon_ids: formData.getAll("addon_ids").map(String),
    wants_call: formData.get("wants_call") === "on",
    consent: formData.get("consent") === "on",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { fieldErrors, formError: "Revisa los campos marcados." };
  }
  const input = parsed.data;

  // 5. Coherencia servicio / paquete / add-ons contra el catálogo activo
  let serviceName: string | null = null;
  if (input.service_id) {
    const { data: svc } = await admin.from("services").select("id, name").eq("id", input.service_id).eq("is_active", true).maybeSingle();
    if (!svc) return { fieldErrors: { service_id: "Servicio no disponible" } };
    serviceName = svc.name;
    if (input.package_id) {
      const { data: pkg } = await admin.from("service_packages").select("id").eq("id", input.package_id).eq("service_id", svc.id).eq("is_active", true).maybeSingle();
      if (!pkg) input.package_id = undefined;
    }
  } else {
    input.package_id = undefined;
  }
  if (input.addon_ids.length) {
    const { data: addons } = await admin.from("service_addons").select("id").in("id", input.addon_ids).eq("is_active", true);
    input.addon_ids = (addons ?? []).map((a) => a.id);
  }

  // 6. Guardar
  const { data: inquiry, error } = await admin
    .from("inquiries")
    .insert({ ...input, ip_hash: ipHash, source: h.get("referer") ?? null })
    .select("id, public_token")
    .single();
  if (error || !inquiry) {
    console.error("[inquiry:insert]", error);
    return { formError: "No pudimos guardar tu solicitud. Inténtalo de nuevo en unos minutos." };
  }

  // 7. Avisos (no bloquean la confirmación si fallan; quedan registrados en notifications)
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const couple = `${input.partner_one_name} & ${input.partner_two_name}`;
  await Promise.allSettled([
    sendEmail({
      to: teamRecipients(),
      template: "team_new_inquiry",
      subject: `Nueva solicitud: ${couple} · ${formatDate(input.wedding_date, "short")}`,
      related: { table: "inquiries", id: inquiry.id },
      replyTo: input.email,
      html: emailLayout({
        title: `Nueva solicitud de ${couple}`,
        paragraphs: [
          `Fecha: ${formatDate(input.wedding_date)}`,
          `Lugar: ${[input.venue, input.city, input.country].filter(Boolean).join(", ") || "Sin indicar"}`,
          `Servicio: ${serviceName ?? "Sin indicar"}`,
          `Contacto: ${input.email} · ${input.whatsapp}`,
          input.message ? `Mensaje: ${input.message}` : "",
        ].filter(Boolean),
        cta: { label: "Abrir en el panel", href: `${site}/admin/leads/${inquiry.id}` },
      }),
    }),
    sendEmail({
      to: input.email,
      template: "couple_inquiry_received",
      subject: "Recibimos tu solicitud — Wedding Memories",
      related: { table: "inquiries", id: inquiry.id },
      html: emailLayout({
        preheader: "Tu fecha aún no está reservada: te contactamos pronto.",
        title: `Gracias, ${input.partner_one_name} y ${input.partner_two_name}`,
        paragraphs: [
          `Recibimos su solicitud para el ${formatDate(input.wedding_date)}. Vamos a revisar disponibilidad y les escribimos muy pronto.`,
          "Importante: enviar la solicitud no reserva la fecha. La reserva se confirma con la cotización aprobada y el anticipo.",
          "Pueden ver el estado de su solicitud en cualquier momento desde este enlace.",
        ],
        cta: { label: "Ver mi solicitud", href: `${site}/solicitud/${inquiry.public_token}` },
      }),
    }),
  ]);

  redirect(`/solicitud/${inquiry.public_token}?nueva=1`);
}

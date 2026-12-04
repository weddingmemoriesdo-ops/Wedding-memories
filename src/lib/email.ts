import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

type SendArgs = {
  to: string | string[];
  subject: string;
  html: string;
  template: string;
  related?: { table: string; id: string };
  replyTo?: string;
};

/**
 * Envía un email con Resend (API REST) y lo registra en `notifications`.
 * Si Resend no está configurado, NO finge el envío: lo registra como fallido.
 */
export async function sendEmail({ to, subject, html, template, related, replyTo }: SendArgs) {
  const recipients = (Array.isArray(to) ? to : [to]).filter(Boolean);
  if (recipients.length === 0) return { ok: false as const, error: "Sin destinatarios" };

  const admin = createAdminClient();
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  let status: "sent" | "failed" = "failed";
  let error: string | null = null;

  if (!apiKey || !from) {
    error = "Resend no está configurado (RESEND_API_KEY / EMAIL_FROM).";
  } else {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: recipients, subject, html, reply_to: replyTo }),
      });
      if (res.ok) status = "sent";
      else error = `Resend ${res.status}: ${await res.text()}`;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }

  await admin.from("notifications").insert(
    recipients.map((recipient) => ({
      channel: "email",
      template,
      recipient,
      subject,
      related_table: related?.table ?? null,
      related_id: related?.id ?? null,
      status,
      error,
      sent_at: status === "sent" ? new Date().toISOString() : null,
    })),
  );

  if (error) console.error(`[email:${template}]`, error);
  return status === "sent" ? { ok: true as const } : { ok: false as const, error };
}

export function teamRecipients() {
  return (process.env.TEAM_NOTIFICATION_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Plantilla base con la identidad de la marca (HTML compatible con clientes de correo). */
export function emailLayout(opts: { preheader?: string; title: string; paragraphs: string[]; cta?: { label: string; href: string } }) {
  const p = opts.paragraphs
    .map((t) => `<p style="margin:0 0 16px;font:15px/1.6 'Nunito Sans',Helvetica,Arial,sans-serif;color:#000000">${esc(t)}</p>`)
    .join("");
  const cta = opts.cta
    ? `<p style="margin:28px 0 0"><a href="${esc(opts.cta.href)}" style="display:inline-block;background:#962020;color:#FFFFFF;font-weight:700;padding:14px 26px;text-decoration:none;font:12px/1 'Nunito Sans',Helvetica,Arial,sans-serif;letter-spacing:.18em;text-transform:uppercase">${esc(opts.cta.label)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;background:#FFFFFF">
<span style="display:none">${esc(opts.preheader ?? "")}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFFFFF"><tr><td align="center" style="padding:48px 20px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%">
<tr><td style="font:italic 22px/1 'Times New Roman',Times,serif;color:#000000;padding-bottom:40px">Wedding Memories</td></tr>
<tr><td style="font:30px/1.2 'Times New Roman',Times,serif;color:#000000;padding-bottom:24px">${esc(opts.title)}</td></tr>
<tr><td>${p}${cta}</td></tr>
<tr><td style="padding-top:48px;font:11px/1.6 'Nunito Sans',Helvetica,Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#962020">A digital home for your wedding memories</td></tr>
</table></td></tr></table></body></html>`;
}

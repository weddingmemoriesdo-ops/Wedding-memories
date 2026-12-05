import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { emailLayout, sendEmail, teamRecipients } from "@/lib/email";
import { formatDateTime } from "@/lib/dates";

/**
 * Webhook de Cal.com: BOOKING_CREATED / BOOKING_RESCHEDULED / BOOKING_CANCELLED.
 * Configurar en Cal.com → Settings → Developer → Webhooks con la URL
 *   https://TU-DOMINIO/api/webhooks/calcom  y el secreto CALCOM_WEBHOOK_SECRET.
 */
type CalPayload = {
  triggerEvent: string;
  payload: {
    uid: string;
    rescheduleUid?: string;
    startTime: string;
    endTime: string;
    title?: string;
    additionalNotes?: string;
    attendees?: { name?: string; email?: string }[];
    responses?: Record<string, { value?: unknown } | undefined>;
    metadata?: Record<string, unknown> & { videoCallUrl?: string };
    videoCallData?: { url?: string };
    location?: string;
  };
};

function validSignature(raw: string, signature: string | null) {
  const secret = process.env.CALCOM_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(raw).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const raw = await request.text();
  if (!validSignature(raw, request.headers.get("x-cal-signature-256"))) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  const body = JSON.parse(raw) as CalPayload;
  const p = body.payload;
  if (!p?.uid) return NextResponse.json({ ok: true, ignored: true });

  const admin = createAdminClient();
  const attendee = p.attendees?.[0];
  const notes = (p.responses?.notes?.value as string | undefined) ?? p.additionalNotes ?? null;
  const meetingUrl = p.videoCallData?.url ?? p.metadata?.videoCallUrl ?? (p.location?.startsWith("http") ? p.location : null);

  if (body.triggerEvent === "BOOKING_CANCELLED") {
    await admin.from("meetings").update({ status: "cancelled", raw: body }).eq("external_uid", p.uid);
    return NextResponse.json({ ok: true });
  }

  if (!["BOOKING_CREATED", "BOOKING_RESCHEDULED"].includes(body.triggerEvent)) {
    return NextResponse.json({ ok: true, ignored: body.triggerEvent });
  }

  // Vincular con la solicitud: primero por token en metadata, luego por email.
  let inquiryId: string | null = null;
  const token = typeof p.metadata?.inquiry === "string" ? p.metadata.inquiry : null;
  if (token) {
    const { data } = await admin.from("inquiries").select("id").eq("public_token", token).maybeSingle();
    inquiryId = data?.id ?? null;
  }
  if (!inquiryId && attendee?.email) {
    const { data } = await admin
      .from("inquiries")
      .select("id")
      .eq("email", attendee.email.toLowerCase())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    inquiryId = data?.id ?? null;
  }

  if (body.triggerEvent === "BOOKING_RESCHEDULED" && p.rescheduleUid) {
    await admin.from("meetings").update({ status: "rescheduled" }).eq("external_uid", p.rescheduleUid);
  }

  const { error } = await admin.from("meetings").upsert(
    {
      external_uid: p.uid,
      provider: "calcom",
      start_at: p.startTime,
      end_at: p.endTime,
      attendee_name: attendee?.name ?? null,
      attendee_email: attendee?.email ?? null,
      reason: notes,
      meeting_url: meetingUrl,
      status: "scheduled",
      inquiry_id: inquiryId,
      raw: body,
    },
    { onConflict: "external_uid" },
  );
  if (error) {
    console.error("[calcom webhook]", error);
    return NextResponse.json({ error: "db" }, { status: 500 });
  }

  if (inquiryId) {
    await admin.from("inquiries").update({ status: "call_scheduled" }).eq("id", inquiryId).in("status", ["new", "contacted"]);
    await admin.from("inquiry_events").insert({
      inquiry_id: inquiryId,
      kind: "call",
      body: `Llamada agendada para ${formatDateTime(p.startTime)} (Cal.com)`,
    });
  }

  await sendEmail({
    to: teamRecipients(),
    template: "team_meeting_booked",
    subject: `Llamada agendada: ${attendee?.name ?? attendee?.email ?? "nuevo contacto"} · ${formatDateTime(p.startTime)}`,
    related: inquiryId ? { table: "inquiries", id: inquiryId } : undefined,
    html: emailLayout({
      title: "Nueva llamada agendada",
      paragraphs: [
        `${attendee?.name ?? "Contacto"} (${attendee?.email ?? "sin email"}) agendó para el ${formatDateTime(p.startTime)}.`,
        notes ? `Motivo: ${notes}` : "",
      ].filter(Boolean),
      cta: { label: "Ver calendario", href: `${process.env.NEXT_PUBLIC_SITE_URL}/admin/calendario` },
    }),
  });

  return NextResponse.json({ ok: true });
}

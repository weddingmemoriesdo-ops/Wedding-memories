import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Destino de los enlaces de email de Supabase (enlace mágico, invitación, recuperación).
 * Ver README → "Plantillas de email de Supabase".
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const code = url.searchParams.get("code");
  const nextParam = url.searchParams.get("next") ?? "/clientes";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/clientes";

  const supabase = await createClient();
  let ok = false;
  if (tokenHash && type) ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  else if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error;

  const dest = request.nextUrl.clone();
  dest.search = "";
  if (ok) {
    dest.pathname = next;
  } else {
    dest.pathname = next.startsWith("/admin") ? "/admin/login" : "/acceso";
    dest.searchParams.set("error", "El enlace venció o ya se usó. Pide uno nuevo.");
  }
  return NextResponse.redirect(dest);
}

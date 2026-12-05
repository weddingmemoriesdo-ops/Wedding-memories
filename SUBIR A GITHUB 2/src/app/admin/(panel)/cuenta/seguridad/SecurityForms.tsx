"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";

export function MfaSetup() {
  const router = useRouter();
  const [factor, setFactor] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  async function start() {
    const supabase = createClient();
    // Limpia intentos previos sin verificar
    const { data: list } = await supabase.auth.mfa.listFactors();
    for (const f of list?.all ?? []) if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `WM ${new Date().toISOString().slice(0, 10)}` });
    if (error || !data) return setMsg(error?.message ?? "No se pudo iniciar.");
    setFactor({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!factor) return;
    const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.replace(/\s/g, "") });
    if (error) return setMsg("Código incorrecto. Inténtalo de nuevo.");
    setMsg("Listo: verificación en dos pasos activada.");
    router.push("/admin");
    router.refresh();
  }

  if (!factor) {
    return (
      <div className="space-y-3 text-[16px] md:text-[14px]">
        <p className="text-black/65">Usa Google Authenticator, 1Password, Authy o similar.</p>
        <button onClick={start} className="btn-primary px-5 py-2.5">Configurar</button>
        {msg && <p className="text-danger">{msg}</p>}
      </div>
    );
  }
  return (
    <form onSubmit={verify} className="space-y-3 text-[16px] md:text-[14px]">
      <p>1. Escanea este código con tu app:</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={factor.qr} alt="Código QR para la app de autenticación" className="h-44 w-44 bg-white p-2" />
      <p className="break-all text-[16px] md:text-[12px] text-black/65">O escribe la clave: {factor.secret}</p>
      <p>2. Escribe el código de 6 dígitos:</p>
      <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" maxLength={7} required className="field text-center font-serif text-[24px] tracking-[0.3em]" />
      <button className="btn-primary px-5 py-2.5">Activar</button>
      {msg && <p className="text-black/65">{msg}</p>}
    </form>
  );
}

export function PasswordForm() {
  const [msg, setMsg] = useState<string | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    const form = new FormData(el);
    const password = String(form.get("password"));
    if (password.length < 12) return setMsg("Usa al menos 12 caracteres.");
    if (password !== form.get("confirm")) return setMsg("Las contraseñas no coinciden.");
    const { error } = await createClient().auth.updateUser({ password });
    setMsg(error ? error.message : "Contraseña actualizada.");
    if (!error) el.reset();
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block"><span className="field-label">Nueva contraseña</span><input name="password" type="password" autoComplete="new-password" required className="field" /></label>
      <label className="block"><span className="field-label">Repetir</span><input name="confirm" type="password" autoComplete="new-password" required className="field" /></label>
      <button className="btn-ghost px-5 py-2.5">Cambiar contraseña</button>
      {msg && <p className="text-[16px] md:text-[13px] text-black/65">{msg}</p>}
    </form>
  );
}

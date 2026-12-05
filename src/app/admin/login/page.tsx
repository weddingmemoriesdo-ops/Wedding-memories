import type { Metadata } from "next";
import { Flash } from "@/components/ui/Flash";
import { Logo } from "@/components/site/Logo";
import { sendPasswordReset, signIn } from "./actions";

export const metadata: Metadata = { title: "Panel", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string; next?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="flex min-h-svh items-center justify-center px-5">
      <div className="w-full max-w-sm">
        <Logo variant="color" className="w-[220px]" />
        <p className="label mt-2 mb-10">Panel del equipo</p>
        <Flash error={sp.error} ok={sp.ok} />
        <form action={signIn} className="space-y-5">
          <input type="hidden" name="next" value={sp.next ?? "/admin"} />
          <label className="block"><span className="field-label">Email</span><input name="email" type="email" required autoComplete="username" className="field" /></label>
          <label className="block"><span className="field-label">Contraseña</span><input name="password" type="password" required autoComplete="current-password" className="field" /></label>
          <button className="btn-primary w-full">Entrar</button>
        </form>
        <details className="mt-8 text-[16px] md:text-[13px] text-black/65">
          <summary className="cursor-pointer">¿Olvidaste tu contraseña?</summary>
          <form action={sendPasswordReset} className="mt-4 flex gap-2">
            <input name="email" type="email" required placeholder="tu@email.com" className="field" />
            <button className="btn-ghost shrink-0 px-4 py-2">Enviar</button>
          </form>
        </details>
      </div>
    </div>
  );
}

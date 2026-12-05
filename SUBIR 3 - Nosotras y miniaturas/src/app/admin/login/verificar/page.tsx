import { Flash } from "@/components/ui/Flash";
import { verifyMfa } from "../actions";

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="flex min-h-svh items-center justify-center px-5">
      <form action={verifyMfa} className="w-full max-w-sm space-y-5">
        <p className="font-serif text-[28px] italic">Verificación en dos pasos</p>
        <p className="text-[16px] md:text-[14px] text-black/65">Escribe el código de 6 dígitos de tu app de autenticación.</p>
        <Flash error={sp.error} />
        <input type="hidden" name="next" value={sp.next ?? "/admin"} />
        <input name="code" inputMode="numeric" pattern="[0-9 ]{6,7}" maxLength={7} required autoFocus autoComplete="one-time-code" className="field text-center font-serif text-[32px] tracking-[0.3em]" />
        <button className="btn-primary w-full">Verificar</button>
      </form>
    </div>
  );
}

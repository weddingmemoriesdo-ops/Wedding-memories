import { requireStaff } from "@/lib/auth";
import { Card, PageHeader } from "@/components/admin/ui";
import { MfaSetup, PasswordForm } from "./SecurityForms";

export const metadata = { title: "Seguridad" };

export default async function SecurityPage({ searchParams }: { searchParams: Promise<{ setup?: string }> }) {
  const { supabase, profile } = await requireStaff({ allowWithoutMfa: true });
  const sp = await searchParams;
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const verified = factors?.totp?.some((f) => f.status === "verified") ?? false;

  return (
    <>
      <PageHeader title="Seguridad de la cuenta" description={profile.email ?? ""} />
      {sp.setup && !verified && (
        <p className="mb-6 border-l-2 border-wine bg-wine/5 px-4 py-3 text-[16px] md:text-[14px]">
          Tu rol ({profile.role}) requiere verificación en dos pasos. Configúrala para acceder al resto del panel.
        </p>
      )}
      <div className="grid max-w-4xl gap-6 md:grid-cols-2">
        <Card title="Verificación en dos pasos">
          {verified ? <p className="text-[16px] md:text-[14px]">Activa. Se te pedirá el código al iniciar sesión.</p> : <MfaSetup />}
        </Card>
        <Card title="Contraseña"><PasswordForm /></Card>
      </div>
    </>
  );
}

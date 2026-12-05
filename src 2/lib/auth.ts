import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type StaffRole = "owner" | "admin" | "editor";

/**
 * Exige un usuario del equipo. Además:
 *  - si el usuario tiene 2FA y la sesión aún no lo verificó → pide el código
 *  - owner/admin sin 2FA configurado → los envía a configurarlo
 */
export async function requireStaff(opts: { minRole?: "admin" | "owner"; allowWithoutMfa?: boolean } = {}) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, full_name, email")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role === "client") redirect("/admin/login?error=" + encodeURIComponent("Tu cuenta no tiene acceso al panel."));

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") redirect("/admin/login/verificar");

  const needsMfa = profile.role === "owner" || profile.role === "admin";
  if (needsMfa && !opts.allowWithoutMfa && aal?.nextLevel !== "aal2") redirect("/admin/cuenta/seguridad?setup=1");

  const rank: Record<string, number> = { editor: 1, admin: 2, owner: 3 };
  if (opts.minRole && rank[profile.role] < rank[opts.minRole]) {
    redirect("/admin?error=" + encodeURIComponent("No tienes permiso para esa sección."));
  }

  return { supabase, user, profile: profile as { id: string; role: StaffRole; full_name: string | null; email: string | null } };
}

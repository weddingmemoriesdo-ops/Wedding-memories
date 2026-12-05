import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Envía a cada pareja a su portal. */
export default async function ClientsIndex() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/acceso");
  // Miembros del equipo que llegan por un enlace de invitación: a configurar su cuenta.
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile && profile.role !== "client") redirect("/admin/cuenta/seguridad");
  const { data } = await supabase.from("couples").select("slug").limit(1).maybeSingle();
  if (!data) redirect("/acceso?error=" + encodeURIComponent("Tu portal aún no está habilitado. Te avisaremos por email cuando esté listo."));
  redirect(`/clientes/${data.slug}`);
}

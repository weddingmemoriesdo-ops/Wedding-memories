import { requireStaff } from "@/lib/auth";
import { Card, Input, PageHeader } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { SingleUpload } from "@/components/admin/uploads";
import { Flash } from "@/components/ui/Flash";
import { changeRole, inviteTeamMember, saveSettings } from "./actions";

export const metadata = { title: "Ajustes" };

const ROLE: Record<string, string> = { owner: "Owner", admin: "Admin", editor: "Editor" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { supabase, profile } = await requireStaff();
  const sp = await searchParams;
  const [{ data: rows }, { data: team }] = await Promise.all([
    supabase.from("settings").select("key, value"),
    supabase.from("profiles").select("id, email, full_name, role").in("role", ["owner", "admin", "editor"]).order("role"),
  ]);
  const s = Object.fromEntries((rows ?? []).map((r) => [r.key, r.value])) as Record<string, string | number | null>;
  const isAdmin = profile.role !== "editor";

  return (
    <>
      <PageHeader title="Ajustes" />
      <Flash ok={sp.ok} error={sp.error} />
      <div className="space-y-6">
        <Card title="Reservas y contacto">
          <form action={saveSettings} className="grid gap-4 md:grid-cols-3">
            <Input label="Bodas por día (capacidad)" name="max_weddings_per_day" type="number" min={1} defaultValue={s.max_weddings_per_day ?? 1} hint="La base de datos impide confirmar más." />
            <Input label="Días de pre-reserva" name="hold_days" type="number" min={1} defaultValue={s.hold_days ?? 7} hint="Luego vence sola si no hay anticipo." />
            <Input label="Anticipo por defecto (%)" name="deposit_percent" type="number" min={0} defaultValue={s.deposit_percent ?? 30} />
            <Input label="Email de contacto" name="contact_email" type="email" defaultValue={s.contact_email as string} />
            <Input label="WhatsApp" name="contact_whatsapp" defaultValue={s.contact_whatsapp as string} placeholder="+1 809 000 0000" />
            <Input label="Cal.com (usuario/evento)" name="calcom_link" defaultValue={s.calcom_link as string} placeholder="weddingmemories/llamada" />
            <Input label="Instagram (URL)" name="instagram_url" defaultValue={s.instagram_url as string} />
            <Input label="TikTok (URL)" name="tiktok_url" defaultValue={s.tiktok_url as string} />
            <div />
            <div className="md:col-span-3">
              <SingleUpload bucket="site" prefix="hero" name="hero_media_path" defaultPath={s.hero_media_path as string} label="Hero del Home (video vertical/horizontal MP4 o foto)" />
            </div>
            <div className="md:col-span-2">
              <SingleUpload bucket="site" prefix="music" name="site_music_path" defaultPath={s.site_music_path as string} accept="audio/mpeg,audio/mp4,audio/aac,audio/ogg" label="Música de ambiente (MP3, 2–4 min, con licencia para uso web comercial)" />
            </div>
            <div className="md:col-span-3 border-t border-black/10 pt-5"><p className="field-label">Página Nosotras: sus fotos (verticales, 4:5)</p></div>
            <div className="md:col-span-3 grid gap-5 md:grid-cols-2">
              <SingleUpload bucket="site" prefix="nosotras" name="about_photo_1_path" defaultPath={s.about_photo_1_path as string} accept="image/*" label="Foto grande (ej. las dos juntas)" />
              <SingleUpload bucket="site" prefix="nosotras" name="about_photo_2_path" defaultPath={s.about_photo_2_path as string} accept="image/*" label="Foto pequeña (ej. trabajando en una boda)" />
            </div>
            <Input label="Crédito de la música (opcional)" name="site_music_credit" defaultValue={s.site_music_credit as string} placeholder="Título — Artista" />
            <div className="md:col-span-3">{isAdmin ? <SubmitButton>Guardar ajustes</SubmitButton> : <p className="text-[16px] md:text-[13px] text-black/65">Solo owner/admin pueden cambiar ajustes.</p>}</div>
          </form>
        </Card>

        <Card title="Equipo">
          <ul className="mb-6 divide-y divide-black/5 text-[16px] md:text-[14px]">
            {team?.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <span>{t.full_name ?? t.email} <span className="text-black/65">· {t.email}</span></span>
                {profile.role === "owner" && t.id !== profile.id && t.role !== "owner" ? (
                  <form action={changeRole} className="flex gap-2">
                    <input type="hidden" name="id" value={t.id} />
                    <select name="role" defaultValue={t.role} className="field py-1.5 text-[16px] md:text-[13px]"><option value="admin">Admin</option><option value="editor">Editor</option><option value="client">Quitar acceso</option></select>
                    <SubmitButton variant="ghost" className="text-[10px]">Aplicar</SubmitButton>
                  </form>
                ) : <span className="label">{ROLE[t.role]}</span>}
              </li>
            ))}
          </ul>
          {profile.role === "owner" && (
            <form action={inviteTeamMember} className="grid gap-3 md:grid-cols-4">
              <Input label="Nombre" name="full_name" />
              <Input label="Email" name="email" type="email" required />
              <label className="block"><span className="field-label">Rol</span><select name="role" className="field"><option value="editor">Editor (contenido, leads)</option><option value="admin">Admin (+ pagos y ajustes)</option></select></label>
              <div className="flex items-end"><SubmitButton>Invitar</SubmitButton></div>
            </form>
          )}
        </Card>
      </div>
    </>
  );
}

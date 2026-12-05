import "server-only";
import { createPublicClient } from "@/lib/supabase/public";

export type PublicSettings = {
  contact_email: string | null;
  contact_whatsapp: string | null;
  instagram_url: string | null;
  tiktok_url: string | null;
  hero_media_path: string | null;
  hero_media_kind: "video" | "photo" | null;
  calcom_link: string | null;
  site_music_path: string | null;
  site_music_credit: string | null;
  about_photo_1_path: string | null;
  about_photo_2_path: string | null;
};

export async function getPublicSettings(): Promise<PublicSettings> {
  const supabase = createPublicClient();
  const { data } = await supabase.from("settings").select("key, value").eq("is_public", true);
  const map = Object.fromEntries((data ?? []).map((r) => [r.key, r.value])) as Record<string, unknown>;
  const str = (k: string) => (typeof map[k] === "string" && map[k] ? (map[k] as string) : null);
  return {
    contact_email: str("contact_email"),
    contact_whatsapp: str("contact_whatsapp"),
    instagram_url: str("instagram_url"),
    tiktok_url: str("tiktok_url"),
    hero_media_path: str("hero_media_path"),
    hero_media_kind: (str("hero_media_kind") as "video" | "photo" | null) ?? "video",
    calcom_link: str("calcom_link") ?? process.env.NEXT_PUBLIC_CALCOM_LINK ?? null,
    site_music_path: str("site_music_path"),
    site_music_credit: str("site_music_credit"),
    about_photo_1_path: str("about_photo_1_path"),
    about_photo_2_path: str("about_photo_2_path"),
  };
}

export function whatsappLink(number: string | null, text?: string) {
  if (!number) return null;
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

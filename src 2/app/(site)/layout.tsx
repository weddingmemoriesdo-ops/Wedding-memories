import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { getPublicSettings, whatsappLink } from "@/lib/settings";
import { publicUrl } from "@/lib/media";
import { SiteMusicProvider } from "@/components/site/SiteMusic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getPublicSettings();
  return (
    <SiteMusicProvider src={publicUrl("site", settings.site_music_path)} credit={settings.site_music_credit}>
      <Header whatsapp={whatsappLink(settings.contact_whatsapp, "Hola Wedding Memories, quisiera información para mi boda.")} />
      <main>{children}</main>
      <Footer />
    </SiteMusicProvider>
  );
}

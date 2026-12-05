import type { Metadata } from "next";
import Link from "next/link";
import { Frame } from "@/components/site/Frame";
import { getPublicSettings } from "@/lib/settings";

export const revalidate = 300;
import { Reveal } from "@/components/site/Reveal";
import { Folio, Kicker, LineTitle } from "@/components/site/Editorial";

export const metadata: Metadata = {
  title: "Nosotras",
  description: "Quiénes somos y cómo trabajamos: contenido digital vertical, natural y dinámico para bodas.",
};

const VALUES = [
  { t: "Lo espontáneo primero.", d: "Buscamos lo que no se puede posar: la risa nerviosa, el abrazo inesperado, la pista llena." },
  { t: "En vertical, nativo del celular.", d: "Cada toma pensada para verse donde la van a ver: en sus manos, a pantalla completa." },
  { t: "Complemento, no sustituto.", d: "Trabajamos en equipo con fotógrafos y videógrafos. Ellos crean lo atemporal; nosotras, la historia en tiempo real." },
  { t: "Discretas y cercanas.", d: "Nos movemos entre los invitados sin interrumpir. Tu boda es tuya." },
];

/* Las fotos de esta página se cargan en /admin/ajustes (hero) y en public/ según docs/ADMIN.md.
   Mientras no existan, se muestran bloques de color de la marca. */
export default async function AboutPage() {
  const settings = await getPublicSettings();
  return (
    <div className="bg-beige">
      <div className="pt-16 md:pt-[76px]"><Folio section="(08) Nosotras" page="p. 40" /></div>

      <section className="mx-auto grid max-w-[1600px] gap-12 px-5 pb-24 pt-12 md:px-8 md:pb-36 lg:grid-cols-12">
        <div className="lg:col-span-6 lg:pt-10">
          <Kicker>Quiénes somos</Kicker>
          <LineTitle className="mt-7 text-[clamp(56px,20vw,72px)] leading-[0.86] tracking-[-0.03em] md:text-[150px]"
            lines={["Hola,", <>somos <em className="text-wine">Ámbar y Caro.</em></>]} />
          <p className="mt-12 max-w-[520px] font-serif text-[22px] leading-[1.45] md:text-[26px]">
            Creamos contenido de bodas como lo haría tu mejor amiga si tuviera ojo de directora: cerca, en el momento y sin interrumpir.
          </p>
        </div>
        <div className="relative h-[520px] md:h-[760px] lg:col-span-5 lg:col-start-8">
          <Reveal variant="wipe" className="absolute right-0 top-0 w-[72%]"><Frame bucket="site" path={settings.about_photo_1_path} kind="photo" alt="Ámbar y Caro, fundadoras de Wedding Memories" ratio="4 / 5" tone="black" note="Retrato fundadora 1" /></Reveal>
          <Reveal variant="wipe" delay={250} className="absolute bottom-0 left-0 w-[52%] outline outline-[14px] outline-beige"><Frame bucket="site" path={settings.about_photo_2_path} kind="photo" alt="Ámbar y Caro trabajando en una boda" ratio="4 / 5" tone="wine" note="Retrato fundadora 2" /></Reveal>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto grid max-w-[1600px] gap-8 px-5 py-24 md:px-8 md:py-36 lg:grid-cols-12">
          <div className="lg:col-span-3"><Kicker>Una carta</Kicker></div>
          <Reveal className="font-serif text-[22px] leading-[1.5] md:text-[30px] lg:col-span-7 lg:col-start-4">
            <p><em>Querida pareja:</em></p>
            <p className="mt-7">
              Wedding Memories nació para capturar lo que pasa entre una foto y otra: los momentos espontáneos, los detalles y las interacciones que hacen única a cada boda. Lo contamos en contenido vertical, natural y dinámico, para que lo revivan y lo compartan desde el primer día.
            </p>
            <p className="mt-7">Nos encantaría ser parte de la suya.</p>
            <p className="mt-12 text-[36px] italic text-wine md:text-[44px]">— Ámbar y Carol</p>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-[1600px] px-5 py-24 md:px-8 md:py-36">
        <h2 className="mb-14 text-[56px] leading-[0.9] tracking-[-0.025em] md:text-[110px]">Cómo <em>trabajamos</em></h2>
        {VALUES.map((v, i) => (
          <Reveal key={v.t} className="grid gap-3 border-t border-black py-8 md:grid-cols-[120px_1fr_380px] md:items-baseline md:gap-6 md:py-9">
            <span className="font-serif text-[24px] italic text-wine">0{i + 1}</span>
            <h3 className="text-[34px] leading-none tracking-[-0.015em] md:text-[58px]">{v.t}</h3>
            <p className="text-[16px] md:text-[15px] leading-relaxed">{v.d}</p>
          </Reveal>
        ))}
        <div className="border-t border-black" />
      </section>

      <section className="bg-black px-5 py-24 text-white md:px-8 md:py-28">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-end justify-between gap-8">
          <p className="font-serif text-[48px] leading-[0.92] tracking-[-0.02em] md:text-[96px]">Nos encantaría <em className="text-wine">conocerlos.</em></p>
          <div className="flex flex-wrap gap-3">
            <Link href="/agendar" className="btn bg-wine text-white hover:bg-white hover:text-black">Agendar una llamada</Link>
            <Link href="/servicios" className="btn-ghost-light">Ver servicios</Link>
          </div>
        </div>
      </section>
    </div>
  );
}

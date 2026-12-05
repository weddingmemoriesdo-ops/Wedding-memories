"use client";

import Link from "next/link";
import { Logo } from "./Logo";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MusicToggle } from "./SiteMusic";

const NAV = [
  { href: "/portfolio", label: "Portfolio" },
  { href: "/servicios", label: "Servicios" },
  { href: "/servicios/digital-wedding-invitations", label: "Invitaciones" },
  { href: "/disponibilidad", label: "Disponibilidad" },
  { href: "/nosotras", label: "Nosotras" },
];

/** Páginas que empiezan sobre fondo negro (el header va en blanco). */
const isDarkPage = (p: string) => p === "/" || p.startsWith("/portfolio");

export function Header({ whatsapp }: { whatsapp?: string | null }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const pathname = usePathname();
  const dark = isDarkPage(pathname);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrolled(window.scrollY > 40);
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  const light = dark || open; // texto blanco
  const surface = open ? "bg-black" : scrolled ? (dark ? "bg-black/90 backdrop-blur-md" : "bg-white/92 backdrop-blur-md") : "bg-transparent";

  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-40 transition-colors duration-500 ${surface} ${light ? "text-white" : "text-black"}`}>
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-5 md:h-[76px] md:gap-8 md:px-8">
          <Link href="/" className="block w-[150px] shrink-0 min-[390px]:w-[168px] md:w-[210px]" aria-label="Wedding Memories, inicio">
            <Logo variant={light ? "white" : "color"} alt="Wedding Memories" />
          </Link>
          <div className="flex items-center gap-3 whitespace-nowrap md:gap-9">
            <nav className="hidden items-center gap-6 min-[1440px]:flex" aria-label="Principal">
              {NAV.map((n) => {
                const active = pathname === n.href || (n.href !== "/servicios" && pathname.startsWith(n.href));
                return (
                  <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined}
                    className={`link-underline text-[12px] uppercase tracking-[0.2em] ${active ? "text-wine" : ""}`}>
                    {n.label}
                  </Link>
                );
              })}
            </nav>
            <MusicToggle />
            <span aria-hidden className="hidden h-[18px] w-px bg-current opacity-30 min-[1440px]:block" />
            <Link href="/acceso" className="hidden text-[12px] uppercase tracking-[0.2em] min-[1440px]:inline">Clientes</Link>
            <Link href="/reservar" className="btn hidden bg-wine py-3 text-white hover:bg-white hover:text-black md:inline-flex">Reservar fecha</Link>
            <button
              className="flex h-11 w-11 flex-col items-center justify-center gap-1.5 border border-current min-[1440px]:hidden"
              onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? "Cerrar menú" : "Abrir menú"}
            >
              <span className={`h-px w-[18px] bg-current transition-transform ${open ? "translate-y-[3.5px] rotate-45" : ""}`} />
              <span className={`h-px w-[18px] bg-current transition-transform ${open ? "-translate-y-[3.5px] -rotate-45" : ""}`} />
            </button>
          </div>
        </div>
        {/* Indicador de lectura */}
        <div className="h-[2px] bg-wine transition-[width] duration-150" style={{ width: `${progress * 100}%` }} aria-hidden />
      </header>

      {/* Menú móvil: portada a pantalla completa */}
      <div id="mobile-menu" className={`fixed inset-0 z-30 flex flex-col justify-between bg-black px-5 pb-28 pt-28 text-white transition-[opacity,visibility] duration-500 min-[1440px]:hidden ${open ? "visible opacity-100" : "invisible opacity-0"}`}>
        <nav className="flex flex-col" aria-label="Móvil">
          {NAV.map((n, i) => (
            <Link key={n.href} href={n.href} className="flex items-baseline gap-4 border-b border-white/20 py-3">
              <span className="font-serif text-[16px] italic text-wine">0{i + 1}</span>
              <span className="font-serif text-[clamp(36px,12vw,52px)] leading-none">{n.label}</span>
            </Link>
          ))}
        </nav>
        <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em]">
          <Link href="/acceso" className="inline-flex min-h-11 items-center">Portal de clientes →</Link>
          <span className="text-white/60">Nº 01 · RD</span>
        </div>
      </div>

      {/* Acciones fijas en celular */}
      <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 gap-px bg-black lg:hidden">
        <Link href="/reservar" className="bg-wine py-[18px] text-center text-[11px] uppercase tracking-[0.2em] text-white">Reservar fecha</Link>
        {whatsapp ? (
          <a href={whatsapp} target="_blank" rel="noopener" className="bg-black py-[18px] text-center text-[11px] uppercase tracking-[0.2em] text-white">WhatsApp</a>
        ) : (
          <Link href="/agendar" className="bg-black py-[18px] text-center text-[11px] uppercase tracking-[0.2em] text-white">Agendar llamada</Link>
        )}
      </div>
    </>
  );
}

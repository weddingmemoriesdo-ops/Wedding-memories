"use client";

import Link from "next/link";
import { Logo } from "@/components/site/Logo";
import { usePathname } from "next/navigation";
import { useState } from "react";

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/leads", label: "Leads" },
  { href: "/admin/reservas", label: "Reservas" },
  { href: "/admin/clientes", label: "Clientes" },
  { href: "/admin/calendario", label: "Calendario" },
  { href: "/admin/servicios", label: "Servicios" },
  { href: "/admin/portfolio", label: "Portfolio" },
  { href: "/admin/testimonios", label: "Testimonios" },
  { href: "/admin/ajustes", label: "Ajustes" },
];
const SOON = ["Content Delivery", "Invitaciones"];

export function Sidebar({ name, role, signOut }: { name: string; role: string; signOut: () => Promise<void> }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <aside className="bg-black text-white lg:fixed lg:inset-y-0 lg:w-60 lg:overflow-y-auto">
      <div className="flex h-14 items-center justify-between border-b border-white/15 px-5 lg:h-auto lg:flex-col lg:items-start lg:border-0 lg:pb-8 lg:pt-7">
        <Link href="/admin" className="block w-[150px] lg:w-[170px]"><Logo variant="white" alt="Wedding Memories" /><span className="mt-1 hidden text-[9px] not-italic uppercase tracking-[0.2em] text-white/60 lg:block" style={{ fontFamily: "var(--font-sans)" }}>Back office</span></Link>
        <button className="-mr-3 min-h-11 px-3 text-[11px] uppercase tracking-[0.2em] lg:hidden" onClick={() => setOpen((v) => !v)} aria-expanded={open}>{open ? "Cerrar" : "Menú"}</button>
      </div>
      <nav className={`${open ? "block" : "hidden"} pb-6 lg:block`} aria-label="Panel">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} onClick={() => setOpen(false)}
            className={`block border-l-[3px] px-5 py-3 text-[16px] md:text-[14px] lg:py-2.5 ${isActive(n.href) ? "border-wine bg-white/10 text-white" : "border-transparent text-white/70 hover:text-white"}`}>
            {n.label}
          </Link>
        ))}
        <p className="mt-6 px-5 text-[10px] uppercase tracking-[0.2em] text-white/50">Próximas fases</p>
        {SOON.map((s) => <span key={s} className="block px-5 py-2 text-[16px] md:text-[14px] text-white/40">{s}</span>)}
        <div className="mx-5 mt-8 border-t border-white/15 pt-4 text-[16px] md:text-[13px]">
          <p className="truncate">{name}</p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-wine">{role}</p>
          <Link href="/admin/cuenta/seguridad" className="mt-3 flex min-h-11 items-center text-white/65 hover:text-white lg:block lg:min-h-0">Seguridad de la cuenta</Link>
          <form action={signOut}><button className="mt-2 min-h-11 text-white/65 hover:text-white lg:min-h-0">Cerrar sesión</button></form>
          <Link href="/" className="mt-2 flex min-h-11 items-center text-white/65 hover:text-white lg:block lg:min-h-0">Ver sitio ↗</Link>
        </div>
      </nav>
    </aside>
  );
}

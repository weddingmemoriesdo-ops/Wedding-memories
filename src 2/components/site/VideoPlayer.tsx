"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * Video del sitio. Empieza en silencio (los navegadores no permiten otra cosa) y,
 * con `sound`, muestra un botón para escuchar el audio original.
 * Solo un video suena a la vez y la música de ambiente se pausa mientras tanto.
 *  - play="auto": en bucle siempre.
 *  - play="hover": al pasar el cursor (escritorio) o al entrar en pantalla (celular).
 */
export function VideoPlayer({
  src, poster, className = "", label, play = "auto", sound = false, soundPosition = "bottom", preload = "metadata",
}: {
  src: string; poster?: string; className?: string; label?: string; play?: "auto" | "hover"; sound?: boolean;
  soundPosition?: "bottom" | "top"; preload?: "auto" | "metadata";
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const id = useId();
  const [audible, setAudible] = useState(false);
  const audibleRef = useRef(false);
  audibleRef.current = audible;

  const announce = (on: boolean) => window.dispatchEvent(new CustomEvent("wm:video-sound", { detail: { id, on } }));

  // Otro video empezó a sonar → este se silencia.
  useEffect(() => {
    const onOther = (e: Event) => {
      const d = (e as CustomEvent<{ id: string; on: boolean }>).detail;
      if (d.on && d.id !== id && ref.current) { ref.current.muted = true; setAudible(false); }
    };
    window.addEventListener("wm:video-sound", onOther);
    return () => window.removeEventListener("wm:video-sound", onOther);
  }, [id]);

  // Al salir de la página con sonido activo, devuelve la música.
  useEffect(() => () => { if (audibleRef.current) announce(false); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (play !== "hover") return;
    const v = ref.current;
    if (!v) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (reduced) return;
    if (finePointer) {
      const host = v.closest("a, figure, [data-hover-host]") ?? v;
      const start = () => void v.play().catch(() => {});
      const stop = () => { if (!audibleRef.current) v.pause(); };
      host.addEventListener("mouseenter", start);
      host.addEventListener("mouseleave", stop);
      return () => { host.removeEventListener("mouseenter", start); host.removeEventListener("mouseleave", stop); };
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) void v.play().catch(() => {});
      else { v.pause(); if (audibleRef.current) { v.muted = true; setAudible(false); announce(false); } }
    }, { threshold: 0.6 });
    io.observe(v);
    return () => io.disconnect();
  }, [play]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    const v = ref.current;
    if (!v) return;
    const next = !audible;
    v.muted = !next;
    if (next) { v.volume = 1; void v.play().catch(() => {}); }
    setAudible(next);
    announce(next);
  };

  return (
    <>
      <video ref={ref} className={`object-cover bg-black/10 ${className}`} src={src} poster={poster}
        autoPlay={play === "auto"} muted loop playsInline preload={preload} aria-label={label} />
      {sound && (
        <button type="button" onClick={toggle} aria-pressed={audible}
          aria-label={audible ? "Silenciar video" : "Escuchar el audio del video"}
          className={`absolute right-3 z-20 flex min-h-11 min-w-11 items-center justify-center gap-2 bg-black/60 px-3 text-[10px] uppercase tracking-[0.2em] text-white backdrop-blur-sm transition-colors hover:bg-wine ${soundPosition === "top" ? "top-[88px] md:top-[100px] md:right-8" : "bottom-3"}`}>
          <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none" />
            {audible ? <><path d="M16 8.5a5 5 0 0 1 0 7" /><path d="M18.5 6a8.5 8.5 0 0 1 0 12" /></> : <path d="M16 9l5 6M21 9l-5 6" />}
          </svg>
          <span className="hidden sm:inline">{audible ? "Sonido" : "Escuchar"}</span>
        </button>
      )}
    </>
  );
}

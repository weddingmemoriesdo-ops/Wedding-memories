"use client";

import { useEffect, useRef } from "react";

/**
 * Video silencioso que se reproduce al pasar el cursor (escritorio) o al entrar en pantalla (celular).
 * Respeta prefers-reduced-motion: no se reproduce solo.
 */
export function HoverVideo({ src, poster, className = "", label }: { src: string; poster?: string; className?: string; label?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (reduced) return;

    if (finePointer) {
      const host = v.closest("a, figure, [data-hover-host]") ?? v;
      const play = () => void v.play().catch(() => {});
      const stop = () => { v.pause(); };
      host.addEventListener("mouseenter", play);
      host.addEventListener("mouseleave", stop);
      return () => { host.removeEventListener("mouseenter", play); host.removeEventListener("mouseleave", stop); };
    }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? void v.play().catch(() => {}) : v.pause()), { threshold: 0.6 });
    io.observe(v);
    return () => io.disconnect();
  }, []);

  return <video ref={ref} className={`object-cover ${className}`} src={src} poster={poster} muted loop playsInline preload="metadata" aria-label={label} />;
}

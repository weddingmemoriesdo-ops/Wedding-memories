"use client";

import { useEffect, useRef } from "react";

/** Aparición al entrar en pantalla. variant="wipe" revela de arriba hacia abajo (imágenes). */
export function Reveal({ children, className = "", delay = 0, variant = "fade" }: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  variant?: "fade" | "wipe";
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("is-visible");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`${variant === "wipe" ? "reveal-wipe" : "reveal"} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

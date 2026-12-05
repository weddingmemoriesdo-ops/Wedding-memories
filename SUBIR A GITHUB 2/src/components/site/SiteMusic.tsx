"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

/**
 * Música de ambiente del sitio.
 * Los navegadores no permiten que una página suene sola al abrirla: el sonido necesita un clic o un toque.
 * Por eso la primera visita abre una portada con «Entrar con música» / «Entrar en silencio».
 * - Entra con un fundido de 3 s, en bucle y a volumen moderado.
 * - Hay un control visible en todo momento para pausarla (WCAG 1.4.2).
 * - Recuerda la elección de cada visitante y se pausa cuando la pestaña no está visible.
 * - Sigue sonando al navegar entre páginas, porque vive en el layout del sitio.
 */
type Ctx = { available: boolean; playing: boolean; toggle: () => void };
const MusicContext = createContext<Ctx>({ available: false, playing: false, toggle: () => {} });
export const useSiteMusic = () => useContext(MusicContext);

const KEY = "wm-music";
const TARGET_VOLUME = 0.45;

export function SiteMusicProvider({ src, credit, children }: { src: string | null; credit?: string | null; children: React.ReactNode }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const fade = useRef<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [gate, setGate] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!src) return;
    let pref: string | null = null;
    try { pref = localStorage.getItem(KEY); } catch { /* almacenamiento no disponible */ }
    // Primera visita: portada de entrada. Visitas siguientes: quedan en silencio con el control a mano.
    if (pref === null) setGate(true);
  }, [src]);

  const fadeTo = useCallback((to: number, ms: number, done?: () => void) => {
    const a = audio.current;
    if (!a) return;
    if (fade.current) cancelAnimationFrame(fade.current);
    const from = a.volume;
    const start = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      a.volume = from + (to - from) * k;
      if (k < 1) fade.current = requestAnimationFrame(step);
      else done?.();
    };
    fade.current = requestAnimationFrame(step);
  }, []);

  const play = useCallback(() => {
    const a = audio.current;
    if (!a) return;
    a.volume = 0;
    a.play().then(() => {
      setPlaying(true);
      fadeTo(TARGET_VOLUME, 3000);
    }).catch(() => setPlaying(false));
  }, [fadeTo]);

  const pause = useCallback(() => {
    fadeTo(0, 700, () => { audio.current?.pause(); });
    setPlaying(false);
  }, [fadeTo]);

  const remember = (v: "on" | "off") => { try { localStorage.setItem(KEY, v); } catch { /* sin almacenamiento */ } };

  const toggle = useCallback(() => {
    if (playing) { pause(); remember("off"); } else { play(); remember("on"); }
  }, [playing, play, pause]);

  const enter = (withMusic: boolean) => {
    if (withMusic) { play(); remember("on"); } else { remember("off"); }
    setLeaving(true);
    window.setTimeout(() => setGate(false), 900);
  };

  // Un video del portfolio con sonido pausa la música; al silenciarlo, la música vuelve.
  const ducked = useRef(false);
  useEffect(() => {
    const onVideo = (e: Event) => {
      const on = (e as CustomEvent<{ on: boolean }>).detail.on;
      if (on && playing) { ducked.current = true; fadeTo(0, 400, () => { audio.current?.pause(); }); setPlaying(false); }
      else if (!on && ducked.current) { ducked.current = false; play(); }
    };
    window.addEventListener("wm:video-sound", onVideo);
    return () => window.removeEventListener("wm:video-sound", onVideo);
  }, [playing, play, fadeTo]);

  // Pausa cuando la pestaña se oculta; retoma si estaba sonando.
  useEffect(() => {
    const onVis = () => {
      const a = audio.current;
      if (!a || !playing) return;
      if (document.hidden) a.pause(); else void a.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [playing]);

  return (
    <MusicContext.Provider value={{ available: Boolean(src), playing, toggle }}>
      {src && <audio ref={audio} src={src} loop preload="auto" />}
      {children}

      {gate && (
        <div role="dialog" aria-modal="true" aria-label="Bienvenida"
          className={`fixed inset-0 z-[60] flex flex-col items-center justify-between bg-black px-6 py-10 text-center text-white transition-opacity duration-[900ms] ${leaving ? "opacity-0" : "opacity-100"}`}>
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/70">Nº 01 · República Dominicana</p>
          <div>
            <p className="font-serif text-[18vw] leading-[0.84] tracking-[-0.035em] md:text-[150px]">
              <span className="wm-line"><span>Wedding</span></span>
              <span className="wm-line"><span style={{ animationDelay: "140ms" }}><em className="text-wine">&amp;</em> Memories</span></span>
            </p>
            <p className="wm-fade mt-6 font-serif text-[20px] italic md:text-[26px]" style={{ animationDelay: "700ms" }}>A digital home for your wedding memories.</p>
          </div>
          <div className="wm-fade flex w-full max-w-md flex-col gap-3" style={{ animationDelay: "1s" }}>
            <button type="button" onClick={() => enter(true)} autoFocus className="btn w-full bg-wine py-5 text-white hover:bg-white hover:text-black">
              Entrar con música
            </button>
            <button type="button" onClick={() => enter(false)} className="min-h-11 py-3 text-[11px] uppercase tracking-[0.2em] text-white/75 hover:text-white">
              Entrar en silencio
            </button>
            {credit && <p className="mt-2 text-[10px] uppercase tracking-[0.2em] text-white/45">Música: {credit}</p>}
          </div>
        </div>
      )}
    </MusicContext.Provider>
  );
}

/** Control de música para el header: barras que se mueven mientras suena. */
export function MusicToggle({ className = "" }: { className?: string }) {
  const { available, playing, toggle } = useSiteMusic();
  if (!available) return null;
  return (
    <button type="button" onClick={toggle} aria-pressed={playing} aria-label={playing ? "Pausar música" : "Reproducir música"}
      className={`flex h-11 min-w-11 items-center justify-center gap-2.5 text-[11px] uppercase tracking-[0.2em] ${className}`}>
      <span aria-hidden className="flex h-3.5 items-end gap-[2px]">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`w-[2px] bg-current ${playing ? "wm-eq" : ""}`}
            style={{ height: playing ? undefined : "3px", animationDelay: `${i * 140}ms` }} />
        ))}
      </span>
      <span className="hidden sm:inline">{playing ? "Música" : "Sonido"}</span>
    </button>
  );
}

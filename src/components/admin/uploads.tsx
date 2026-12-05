"use client";

import { useRef, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/browser";
import { publicUrl, type PublicBucket } from "@/lib/media";
import { slugify } from "@/lib/slug";

const MAX_MB = 50; // límite del bucket (ver 0003_storage.sql)

function safeName(file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
  const base = slugify(file.name.replace(/\.[^.]+$/, "")) || "archivo";
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${base}.${ext}`;
}

async function readDimensions(file: File): Promise<{ width?: number; height?: number }> {
  const url = URL.createObjectURL(file);
  try {
    if (file.type.startsWith("image/")) {
      const img = new Image();
      img.src = url;
      await img.decode();
      return { width: img.naturalWidth, height: img.naturalHeight };
    }
    if (file.type.startsWith("video/")) {
      const v = document.createElement("video");
      v.preload = "metadata";
      v.src = url;
      await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = rej; });
      return { width: v.videoWidth, height: v.videoHeight };
    }
  } catch { /* sin dimensiones */ }
  finally { URL.revokeObjectURL(url); }
  return {};
}

/** Toma un fotograma del video (a 0.5 s) como JPEG de hasta 720 px de ancho. */
export async function captureVideoPoster(src: string | File): Promise<Blob | null> {
  const url = typeof src === "string" ? src : URL.createObjectURL(src);
  try {
    const v = document.createElement("video");
    v.crossOrigin = "anonymous";
    v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
    await new Promise<void>((res, rej) => { v.onloadeddata = () => res(); v.onerror = () => rej(new Error("video")); });
    v.currentTime = Math.min(0.5, (v.duration || 1) / 2);
    await new Promise<void>((res) => { v.onseeked = () => res(); });
    const w = Math.min(720, v.videoWidth || 720);
    const h = Math.round(((v.videoHeight || 1280) / (v.videoWidth || 720)) * w);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    c.getContext("2d")?.drawImage(v, 0, 0, w, h);
    return await new Promise((res) => c.toBlob((b) => res(b), "image/jpeg", 0.82));
  } catch { return null; }
  finally { if (typeof src !== "string") URL.revokeObjectURL(url); }
}

/** Sube un archivo y guarda su ruta en un input oculto del formulario padre. */
export function SingleUpload({ bucket, prefix, name, defaultPath, label, accept = "image/*,video/mp4,video/webm" }: {
  bucket: PublicBucket; prefix: string; name: string; defaultPath?: string | null; label: string; accept?: string;
}) {
  const [path, setPath] = useState(defaultPath ?? "");
  const [status, setStatus] = useState<string | null>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) return setStatus(`El archivo supera ${MAX_MB} MB.`);
    setStatus("Subiendo…");
    const target = `${prefix}/${safeName(file)}`;
    const { error } = await createClient().storage.from(bucket).upload(target, file, { cacheControl: "31536000", contentType: file.type });
    if (error) return setStatus(`Error: ${error.message}`);
    setPath(target);
    setStatus("Listo. Recuerda guardar.");
  }

  const url = publicUrl(bucket, path);
  const isVideo = /\.(mp4|webm|mov)$/i.test(path);
  const isAudio = /\.(mp3|m4a|aac|ogg)$/i.test(path);
  return (
    <div>
      <span className="field-label">{label}</span>
      <input type="hidden" name={name} value={path} />
      <div className="flex items-start gap-4">
        <div className="h-32 w-24 shrink-0 overflow-hidden bg-beige">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {url && !isAudio && (isVideo ? <video src={url} muted className="h-full w-full object-cover" /> : <img src={url} alt="" className="h-full w-full object-cover" />)}
        </div>
        <div className="space-y-2 text-[16px] md:text-[13px]">
          <input type="file" accept={accept} onChange={onChange} className="block text-[16px] md:text-[13px]" />
          {url && isAudio && <audio src={url} controls className="w-64" />}
          {path && <button type="button" onClick={() => setPath("")} className="text-black/65 underline">Quitar</button>}
          {status && <p className="text-black/65">{status}</p>}
        </div>
      </div>
    </div>
  );
}

export type UploadedMedia = { path: string; kind: "photo" | "video"; width?: number; height?: number; poster?: string };

/** Sube varios archivos y luego llama a un Server Action para registrarlos en la base de datos. */
export function MultiUpload({ bucket, prefix, register, ownerId }: {
  bucket: PublicBucket; prefix: string; ownerId: string;
  register: (ownerId: string, items: UploadedMedia[]) => Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<{ name: string; state: string }[]>([]);
  const [, startTransition] = useTransition();

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files: File[] = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setRows(files.map((f) => ({ name: f.name, state: "En cola" })));
    const supabase = createClient();
    const done: UploadedMedia[] = [];

    // De a 3 en paralelo para no saturar conexiones móviles
    let i = 0;
    const worker = async () => {
      while (i < files.length) {
        const idx = i++;
        const f = files[idx];
        const set = (state: string) => setRows((r) => r.map((x, j) => (j === idx ? { ...x, state } : x)));
        if (f.size > MAX_MB * 1024 * 1024) { set(`Supera ${MAX_MB} MB`); continue; }
        set("Subiendo…");
        const dims = await readDimensions(f);
        const target = `${prefix}/${safeName(f)}`;
        const { error } = await supabase.storage.from(bucket).upload(target, f, { cacheControl: "31536000", contentType: f.type });
        if (error) { set(`Error: ${error.message}`); continue; }
        let poster: string | undefined;
        if (f.type.startsWith("video/")) {
          // Miniatura para que el video se vea al instante en la web, antes de cargar.
          set("Creando miniatura…");
          const blob = await captureVideoPoster(f);
          if (blob) {
            const pp = `${target.replace(/\.[^.]+$/, "")}-poster.jpg`;
            const { error: pe } = await supabase.storage.from(bucket).upload(pp, blob, { cacheControl: "31536000", contentType: "image/jpeg" });
            if (!pe) poster = pp;
          }
        }
        done.push({ path: target, kind: f.type.startsWith("video/") ? "video" : "photo", ...dims, poster });
        set("Subido");
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    if (done.length) startTransition(() => register(ownerId, done));
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="border border-dashed border-black/25 p-5">
      <input ref={inputRef} type="file" multiple accept="image/*,video/mp4,video/webm" onChange={onChange} className="text-[16px] md:text-[13px]" />
      <p className="mt-2 text-[16px] md:text-[12px] text-black/65">Fotos o videos de hasta {MAX_MB} MB. Para videos más pesados, comprime a 1080×1920 H.264 antes de subir.</p>
      {rows.length > 0 && (
        <ul className="mt-3 space-y-1 text-[16px] md:text-[12px]">
          {rows.map((r, i) => <li key={i} className="flex justify-between gap-4"><span className="truncate">{r.name}</span><span className="text-black/65">{r.state}</span></li>)}
        </ul>
      )}
    </div>
  );
}

/** Crea miniaturas para videos ya subidos que no tienen una. */
export function PosterFixer({ bucket, prefix, items, save }: {
  bucket: PublicBucket; prefix: string; items: { id: string; path: string }[];
  save: (mediaId: string, posterPath: string) => Promise<void>;
}) {
  const [state, setState] = useState<string | null>(null);
  if (!items.length) return null;
  async function run() {
    const supabase = createClient();
    let ok = 0;
    for (const [n, it] of items.entries()) {
      setState(`Creando miniaturas… ${n + 1} de ${items.length}`);
      const url = publicUrl(bucket, it.path);
      if (!url) continue;
      const blob = await captureVideoPoster(url);
      if (!blob) continue;
      const pp = `${prefix}/${Date.now()}-${it.id.slice(0, 8)}-poster.jpg`;
      const { error } = await supabase.storage.from(bucket).upload(pp, blob, { cacheControl: "31536000", contentType: "image/jpeg" });
      if (error) continue;
      await save(it.id, pp);
      ok++;
    }
    setState(`Listo: ${ok} de ${items.length} miniaturas creadas. Recarga la página.`);
  }
  return (
    <div className="mb-4 flex flex-wrap items-center gap-4 bg-beige px-4 py-3 text-[16px] md:text-[13px]">
      <span>{items.length} video(s) sin miniatura: en la web se ven en negro mientras cargan.</span>
      <button type="button" onClick={run} className="btn-primary min-h-11 px-4 py-2 text-[10px]">Crear miniaturas</button>
      {state && <span className="text-black/65">{state}</span>}
    </div>
  );
}

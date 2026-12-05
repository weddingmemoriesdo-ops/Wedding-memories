import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Flash } from "@/components/ui/Flash";

export const metadata: Metadata = { title: "Acceso clientes", robots: { index: false } };

async function sendMagicLink(formData: FormData) {
  "use server";
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) redirect("/acceso?error=" + encodeURIComponent("Escribe un email válido."));
  const supabase = await createClient();
  // shouldCreateUser: false → solo parejas que el equipo dio de alta pueden entrar.
  await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirm?next=/clientes` },
  });
  // Mismo mensaje exista o no la cuenta (no revela quién es cliente).
  redirect("/acceso?ok=" + encodeURIComponent("Si tu email está registrado, te enviamos un enlace de acceso. Revisa tu bandeja."));
}

export default async function AccessPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect("/clientes");

  return (
    <div className="mx-auto flex min-h-[80svh] max-w-md flex-col justify-center px-5 pt-28">
      <p className="label mb-6">Portal de clientes</p>
      <h1 className="display text-[56px]">Bienvenidos <em>de vuelta</em></h1>
      <p className="mt-6 text-[16px] text-black/65">Escribe el email con el que reservaron. Te enviaremos un enlace para entrar, sin contraseñas.</p>
      <div className="mt-10"><Flash ok={sp.ok} error={sp.error} /></div>
      <form action={sendMagicLink} className="space-y-5">
        <input name="email" type="email" required autoComplete="email" placeholder="nombre@email.com"
          className="w-full border-0 border-b border-black/25 bg-transparent px-0 py-3 font-serif text-[28px] outline-none focus:border-black" />
        <button className="btn-primary w-full">Enviar enlace</button>
      </form>
    </div>
  );
}

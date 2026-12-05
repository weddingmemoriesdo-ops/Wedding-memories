import { redirect } from "next/navigation";

/** Redirige mostrando un mensaje (?error= u ?ok=) que lee el componente <Flash>. */
export function flash(path: string, kind: "error" | "ok", message: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}${kind}=${encodeURIComponent(message)}`);
}

/** Traduce errores de Postgres/Supabase a un mensaje legible. */
export function dbMessage(error: { message?: string; code?: string } | null | undefined) {
  if (!error) return "Error desconocido.";
  if (error.code === "23505") return "Ya existe un registro con ese valor (slug o email duplicado).";
  if (error.code === "42501") return "No tienes permiso para hacer esto.";
  return error.message ?? "Error en la base de datos.";
}

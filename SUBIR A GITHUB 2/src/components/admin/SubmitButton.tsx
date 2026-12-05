"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({ children, variant = "primary", className = "", confirm }: {
  children: React.ReactNode; variant?: "primary" | "ghost" | "danger"; className?: string; confirm?: string;
}) {
  const { pending } = useFormStatus();
  const cls = variant === "primary" ? "btn-primary" : variant === "danger" ? "btn border border-danger/40 text-danger hover:bg-danger hover:text-white" : "btn-ghost";
  return (
    <button
      type="submit"
      disabled={pending}
      className={`${cls} px-5 py-2.5 ${className}`}
      onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}
    >
      {pending ? "Guardando…" : children}
    </button>
  );
}

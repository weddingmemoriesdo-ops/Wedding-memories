import Link from "next/link";
import { bookingStatusLabel, inquiryStatusLabel } from "@/lib/labels";

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-black pb-6">
      <div>
        <h1 className="text-[40px] leading-none md:text-[56px]">{title}</h1>
        {description && <p className="mt-2 text-[16px] md:text-[14px] text-black/65">{description}</p>}
      </div>
      {action}
    </div>
  );
}

const TONE: Record<string, string> = {
  new: "bg-wine text-white",
  contacted: "bg-beige",
  call_scheduled: "bg-beige",
  quoted: "bg-beige",
  won: "bg-success text-white",
  lost: "bg-black/10 text-black/65",
  spam: "bg-black/10 text-black/65",
  requested: "bg-wine text-white",
  in_review: "bg-beige",
  pre_reserved: "border border-black",
  confirmed: "bg-success text-white",
  completed: "bg-black text-white",
  cancelled: "bg-black/10 text-black/65",
  rejected: "bg-black/10 text-black/65",
};

export function StatusBadge({ status, kind }: { status: string; kind: "inquiry" | "booking" }) {
  const label = kind === "inquiry" ? inquiryStatusLabel[status] : bookingStatusLabel[status];
  return <span className={`inline-block whitespace-nowrap px-2 py-0.5 text-[11px] uppercase tracking-[0.1em] ${TONE[status] ?? "bg-beige"}`}>{label ?? status}</span>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="border border-dashed border-black/20 p-10 text-center text-[16px] md:text-[14px] text-black/65">{children}</div>;
}

export function Card({ title, children, action }: { title?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="border-t border-black bg-white pt-4">
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-4">
          {title && <h2 className="font-sans text-[11px] uppercase tracking-[0.2em]">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto border-t border-black">
      <table className="w-full min-w-[640px] text-left text-[16px] md:text-[14px]">
        <thead className="border-b border-black/10 text-[11px] uppercase tracking-[0.12em] text-black/65">
          <tr>{head.map((h) => <th key={h} className="px-4 py-3 font-normal">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-black/5">{children}</tbody>
      </table>
    </div>
  );
}

export function RowLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="font-medium underline-offset-4 hover:underline">{children}</Link>;
}

export function Input({ label, name, defaultValue, type = "text", required, placeholder, step, min, hint, className = "" }: {
  label: string; name: string; defaultValue?: string | number | null; type?: string; required?: boolean;
  placeholder?: string; step?: string; min?: string | number; hint?: string; className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="field-label">{label}{required && " *"}</span>
      <input name={name} type={type} defaultValue={defaultValue ?? ""} required={required} placeholder={placeholder} step={step} min={min} className="field" />
      {hint && <span className="mt-1 block text-[16px] md:text-[12px] text-black/65">{hint}</span>}
    </label>
  );
}

export function Textarea({ label, name, defaultValue, rows = 4, hint, className = "" }: {
  label: string; name: string; defaultValue?: string | null; rows?: number; hint?: string; className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="field-label">{label}</span>
      <textarea name={name} rows={rows} defaultValue={defaultValue ?? ""} className="field" />
      {hint && <span className="mt-1 block text-[16px] md:text-[12px] text-black/65">{hint}</span>}
    </label>
  );
}

export function Checkbox({ label, name, defaultChecked }: { label: string; name: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-center gap-2 text-[16px] md:text-[14px]">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="accent-[#962020]" /> {label}
    </label>
  );
}

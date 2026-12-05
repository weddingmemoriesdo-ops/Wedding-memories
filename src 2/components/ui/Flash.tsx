export function Flash({ error, ok }: { error?: string | string[]; ok?: string | string[] }) {
  const e = Array.isArray(error) ? error[0] : error;
  const o = Array.isArray(ok) ? ok[0] : ok;
  if (!e && !o) return null;
  return (
    <div
      role={e ? "alert" : "status"}
      className={`mb-6 border-l-2 px-4 py-3 text-[16px] md:text-[14px] ${e ? "border-danger bg-danger/5 text-danger" : "border-success bg-success/5 text-success"}`}
    >
      {e ?? o}
    </div>
  );
}

import { Input, Textarea } from "@/components/admin/ui";

type Couple = {
  slug?: string; partner_one_name?: string; partner_two_name?: string; email?: string; whatsapp?: string | null;
  wedding_date?: string | null; venue?: string | null; city?: string | null; country?: string | null;
  preferred_currency?: string; internal_notes?: string | null;
};

export function CoupleFields({ c = {} }: { c?: Couple }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Input label="Nombre de la novia" name="partner_one_name" defaultValue={c.partner_one_name} required />
      <Input label="Nombre del novio" name="partner_two_name" defaultValue={c.partner_two_name} required />
      <Input label="Email" name="email" type="email" defaultValue={c.email} required />
      <Input label="WhatsApp" name="whatsapp" defaultValue={c.whatsapp} />
      <Input label="Fecha de la boda" name="wedding_date" type="date" defaultValue={c.wedding_date} />
      <label className="block">
        <span className="field-label">Moneda preferida</span>
        <select name="preferred_currency" defaultValue={c.preferred_currency ?? "USD"} className="field"><option>USD</option><option>DOP</option></select>
      </label>
      <Input label="Lugar" name="venue" defaultValue={c.venue} />
      <Input label="Ciudad" name="city" defaultValue={c.city} />
      <Input label="País" name="country" defaultValue={c.country ?? "República Dominicana"} />
      <Input label="Slug (URL del portal)" name="slug" defaultValue={c.slug} hint="Se usará en /clientes/slug. Solo letras, números y guiones." />
      <Textarea label="Notas internas" name="internal_notes" defaultValue={c.internal_notes} className="md:col-span-2" />
    </div>
  );
}

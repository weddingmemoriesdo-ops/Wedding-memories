import { requireStaff } from "@/lib/auth";
import { PageHeader } from "@/components/admin/ui";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { Flash } from "@/components/ui/Flash";
import { CoupleFields } from "../CoupleForm";
import { createCouple } from "../actions";

export default async function NewCouplePage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  return (
    <>
      <PageHeader title="Nuevo cliente" description="Para parejas que llegan por otro canal. Las del formulario se crean desde Leads." />
      <Flash error={sp.error} />
      <form action={createCouple} className="max-w-3xl space-y-6">
        <CoupleFields />
        <SubmitButton>Crear cliente</SubmitButton>
      </form>
    </>
  );
}

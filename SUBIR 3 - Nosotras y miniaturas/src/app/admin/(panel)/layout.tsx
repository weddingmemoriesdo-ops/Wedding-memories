import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { Sidebar } from "@/components/admin/Sidebar";
import { signOut } from "../login/actions";

export const metadata: Metadata = { title: { default: "Panel", template: "%s · Panel WM" }, robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireStaff({ allowWithoutMfa: true });
  return (
    <div className="min-h-svh bg-white">
      <Sidebar name={profile.full_name ?? profile.email ?? ""} role={profile.role} signOut={signOut} />
      <div className="px-5 py-8 lg:ml-60 lg:px-10 lg:py-10">{children}</div>
    </div>
  );
}

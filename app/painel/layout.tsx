import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import DashboardSidebar from "@/components/DashboardSidebar";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function PainelLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/painel");
  }

  return (
    <div className="shell dashboard-layout">
      <DashboardSidebar
        userName={user.name}
        companyName={user.companyName}
        role={user.role}
      />
      <div className="dashboard-content">{children}</div>
    </div>
  );
}

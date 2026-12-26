import { redirect } from "next/navigation";
import SchedulesManager from "@/components/SchedulesManager";
import { getCurrentUser } from "@/lib/auth";
import { listSchedules } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Escalas 5x2 salvas",
};

export default async function PainelEscalasPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/painel/escalas");
  const schedules = listSchedules(user.id);
  return <SchedulesManager initialSchedules={schedules} />;
}

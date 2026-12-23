import { redirect } from "next/navigation";
import TeamsManager from "@/components/TeamsManager";
import { getCurrentUser } from "@/lib/auth";
import { listEmployees, listTeams } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Equipes e Colaboradores",
};

export default async function PainelEquipesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/painel/equipes");
  const teams = listTeams(user.id);
  const employees = listEmployees(user.id);
  return <TeamsManager initialTeams={teams} initialEmployees={employees} />;
}

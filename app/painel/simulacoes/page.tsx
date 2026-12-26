import { redirect } from "next/navigation";
import SimulationsManager from "@/components/SimulationsManager";
import { getCurrentUser } from "@/lib/auth";
import { listSimulations } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Minhas Simulações",
};

export default async function PainelSimulacoesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/painel/simulacoes");
  const simulations = listSimulations(user.id);
  return <SimulationsManager initialSimulations={simulations} />;
}

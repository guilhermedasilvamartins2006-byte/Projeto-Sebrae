import SimulatorWorkspace from "@/components/SimulatorWorkspace";
import { getCurrentUser } from "@/lib/auth";
import { getSimulation, getTemplateBySlug, listSimulations } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Simulador 5x2",
  description: "Compare cobertura, horas e custos estimados nos cenários 44h, 42h e 40h.",
};

export default async function SimuladorPage(props: {
  searchParams: Promise<{ id?: string; template?: string }>;
}) {
  const params = await props.searchParams;
  const user = await getCurrentUser();
  const initialTemplate = params.template ? getTemplateBySlug(params.template) : null;
  const initialSaved = user ? listSimulations(user.id) : [];
  const initialSimulation = user && params.id ? getSimulation(user.id, params.id) : null;

  return (
    <>
      <section className="page-hero">
        <div className="shell">
          <p className="eyebrow">Simulador demonstrativo</p>
          <h1>Compare 44h, 42h e 40h antes de mudar sua escala</h1>
          <p className="page-hero__description">
            Ajuste os dados reais da operação, adicione encargos didáticos opcionais, salve seus cenários e envie direto para o montador 5x2.
          </p>
        </div>
      </section>
      <section className="page-section page-section--compact">
        <div className="shell">
          <SimulatorWorkspace
            initialUser={user ? { id: user.id, name: user.name } : null}
            initialSimulation={initialSimulation}
            initialTemplate={initialTemplate}
            initialSaved={initialSaved}
          />
        </div>
      </section>
    </>
  );
}

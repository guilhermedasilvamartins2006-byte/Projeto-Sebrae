import SimulatorWorkspace from "@/components/SimulatorWorkspace";
import { getCurrentUser } from "@/lib/auth";
import { getSimulation, getTemplateBySlug, listSimulations } from "@/lib/repositories";
import { isValidTaxRegime } from "@/lib/taxation";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Simulador 5x2",
  description: "Compare cobertura, impostos por regime tributário e custos nos cenários 44h, 42h e 40h.",
};

export default async function SimuladorPage(props: {
  searchParams: Promise<{ id?: string; template?: string; regime?: string }>;
}) {
  const params = await props.searchParams;
  const user = await getCurrentUser();
  const initialTemplate = params.template ? getTemplateBySlug(params.template) : null;
  const initialSaved = user ? listSimulations(user.id) : [];
  const initialSimulation = user && params.id ? getSimulation(user.id, params.id) : null;
  const initialRegime = params.regime && isValidTaxRegime(params.regime) ? params.regime : undefined;

  return (
    <>
      <section className="page-hero">
        <div className="shell">
          <p className="eyebrow">Simulador demonstrativo · Tabelas 2026</p>
          <h1>Compare 44h, 42h e 40h com impostos e encargos reais</h1>
          <p className="page-hero__description">
            Ajuste operação e regime tributário (Simples, Anexo IV, Lucro Presumido/Real ou MEI) e veja mini-relatórios detalhando cada imposto, provisão, DSR e Hora Extra 50%.
          </p>
        </div>
      </section>
      <section className="page-section page-section--compact">
        <div className="shell">
          <SimulatorWorkspace
            initialUser={user ? { id: user.id, name: user.name } : null}
            initialSimulation={initialSimulation}
            initialTemplate={initialTemplate}
            initialRegime={initialRegime}
            initialSaved={initialSaved}
          />
        </div>
      </section>
    </>
  );
}

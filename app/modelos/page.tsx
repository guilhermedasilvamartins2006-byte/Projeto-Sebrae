import TemplatesCatalog from "@/components/TemplatesCatalog";
import { listTemplates } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Modelos por Setor",
  description: "Explore modelos de operação 5x2 prontos para mercados, farmácias, restaurantes e serviços.",
};

export default function ModelosPage() {
  const templates = listTemplates();

  return (
    <>
      <section className="page-hero">
        <div className="shell">
          <p className="eyebrow">Catálogo prático</p>
          <h1>Modelos 5x2 por segmento de negócio</h1>
          <p className="page-hero__description">
            Escolha uma referência próxima da sua realidade e abra direto no Simulador ou no Montador de Escalas.
          </p>
        </div>
      </section>
      <section className="page-section page-section--compact">
        <div className="shell">
          <TemplatesCatalog initialTemplates={templates} />
        </div>
      </section>
    </>
  );
}

import FaqInteractive from "@/components/FaqInteractive";

export const metadata = {
  title: "Dúvidas frequentes",
  description: "Respostas rápidas sobre simulador, escala 5x2, planos e segurança dos dados.",
};

export default function DuvidasPage() {
  return (
    <>
      <section className="page-hero">
        <div className="shell">
          <p className="eyebrow">Central de ajuda</p>
          <h1>Dúvidas frequentes</h1>
          <p className="page-hero__description">
            Pesquise por tema ou filtre por categoria para entender limites didáticos, segurança e recursos da plataforma.
          </p>
        </div>
      </section>
      <section className="page-section page-section--compact">
        <div className="shell">
          <FaqInteractive />
        </div>
      </section>
    </>
  );
}

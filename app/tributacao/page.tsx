import TaxComparisonPage from "@/components/TaxComparisonPage";

export const metadata = {
  title: "Tributação e Encargos 2026",
  description:
    "Compare custos trabalhistas e impostos entre Simples Nacional, Anexo IV, Lucro Presumido/Real e MEI com base legal de 2026.",
};

export default function TributacaoPage() {
  return (
    <>
      <section className="page-hero">
        <div className="shell">
          <p className="eyebrow">Base jurídica e fiscal · 2026</p>
          <h1>Tributação, encargos e custo real da folha na escala 5x2</h1>
          <p className="page-hero__description">
            Compare Simples Nacional (Anexos I/II/III/V e Anexo IV), Lucro Presumido/Real e MEI com mini-relatórios fator a fator, INSS progressivo 2026, IRRF (Lei nº 15.270/2025) e regras CLT.
          </p>
        </div>
      </section>
      <section className="page-section page-section--compact">
        <div className="shell">
          <TaxComparisonPage />
        </div>
      </section>
    </>
  );
}

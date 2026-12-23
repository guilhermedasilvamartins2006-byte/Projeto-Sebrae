import PlansInteractive from "@/components/PlansInteractive";

export const metadata = {
  title: "Planos e Contato",
  description: "Compare os planos Básico e Pro e solicite o teste grátis de 7 dias.",
};

export default function PlanosPage() {
  return (
    <>
      <section className="page-hero">
        <div className="shell">
          <p className="eyebrow">Modelo comercial</p>
          <h1>Planos claros para crescer no seu ritmo</h1>
          <p className="page-hero__description">
            Alterne entre cobrança mensal e anual (-20%) e envie seu pedido de teste grátis de 7 dias direto pelo formulário.
          </p>
        </div>
      </section>
      <section className="page-section page-section--compact">
        <div className="shell">
          <PlansInteractive />
        </div>
      </section>
    </>
  );
}

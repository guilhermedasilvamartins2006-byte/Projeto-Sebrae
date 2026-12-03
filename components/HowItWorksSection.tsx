import Icon from "@/components/ui/Icon";
import SectionHeading from "@/components/ui/SectionHeading";

const steps = [
  {
    number: "01",
    icon: "users" as const,
    title: "Informe sua operação",
    description: "Adicione horário de funcionamento, tamanho da equipe e cobertura necessária.",
  },
  {
    number: "02",
    icon: "chart" as const,
    title: "Compare alternativas",
    description: "Avalie diferentes jornadas e veja o impacto de redistribuir turnos ou ampliar a equipe.",
  },
  {
    number: "03",
    icon: "calendar" as const,
    title: "Planeje os próximos passos",
    description: "Use as estimativas para conversar com RH, contabilidade e sua equipe antes de decidir.",
  },
];

export default function HowItWorksSection() {
  return (
    <section className="section how-section section-anchor" id="como-funciona">
      <div className="shell">
        <SectionHeading
          eyebrow="Um passo de cada vez"
          title="Clareza para planejar. Espaço para decidir."
          description="Uma demonstração simples para transformar uma dúvida operacional em próximos passos concretos."
          align="center"
        />

        <div className="steps-grid">
          {steps.map((step) => (
            <article className="step-card" key={step.number}>
              <div className="step-card__top">
                <span className="step-card__number">{step.number}</span>
                <span className="step-card__icon"><Icon name={step.icon} size={21} /></span>
              </div>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

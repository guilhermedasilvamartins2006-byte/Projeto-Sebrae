import Icon from "@/components/ui/Icon";
import SectionHeading from "@/components/ui/SectionHeading";

const benefits = [
  {
    icon: "clock" as const,
    eyebrow: "Tempo",
    title: "Simule a economia real",
    description: "Compare reorganização de turnos, horas extras e contratação para encontrar alternativas.",
    className: "benefit-card--mint",
  },
  {
    icon: "chart" as const,
    eyebrow: "Cenários",
    title: "Regras e modelos por setor",
    description: "Explore jornadas e modelos operacionais adequados à realidade do seu segmento.",
    className: "benefit-card--blue",
  },
  {
    icon: "shield" as const,
    eyebrow: "Transparência",
    title: "Acompanhe cada fase",
    description: "Organize pendências, trocas e alertas de jornada em uma visão contínua da operação.",
    className: "benefit-card--cream",
  },
];

export default function BenefitsSection() {
  return (
    <section className="section benefits-section section-anchor" id="beneficios">
      <div className="shell benefits-section__inner">
        <div className="benefits-section__intro">
          <SectionHeading
            eyebrow="Pensado para pequenos negócios"
            title="Decisões melhores começam com uma visão simples."
            description="A demonstração organiza os dados que mais pesam na rotina de quem monta escalas."
          />
          <a className="text-link text-link--dark" href="#simulador">
            Explorar o simulador <Icon name="arrow-right" size={17} />
          </a>
        </div>

        <div className="benefits-grid">
          {benefits.map((benefit) => (
            <article className={`benefit-card ${benefit.className}`} key={benefit.eyebrow}>
              <div className="benefit-card__icon"><Icon name={benefit.icon} size={22} /></div>
              <p className="eyebrow">{benefit.eyebrow}</p>
              <h3>{benefit.title}</h3>
              <p className="benefit-card__description">{benefit.description}</p>
              <span className="benefit-card__decor" aria-hidden="true" />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

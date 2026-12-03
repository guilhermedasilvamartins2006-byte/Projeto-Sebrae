import Icon from "@/components/ui/Icon";
import SectionHeading from "@/components/ui/SectionHeading";

const audiences = ["Lojas e mercados", "Farmácias", "Bares e restaurantes", "Serviços contínuos", "MEIs, MEs e EPPs", "RH e departamento pessoal"];

const plans = [
  { name: "Básico", price: "69,90", description: "Para organizar a primeira simulação e acompanhar uma operação.", features: ["Simulação de escala 5x2", "Modelos por segmento", "Alertas de pendências"] },
  { name: "Pro", price: "149,90", description: "Para equipes que precisam comparar cenários com mais frequência.", features: ["Tudo do Básico", "Exportação e compartilhamento", "Acompanhamento de múltiplas equipes"], featured: true },
];

export default function PlansSection() {
  return (
    <section className="section plans-section section-anchor" id="planos">
      <div className="shell">
        <SectionHeading eyebrow="Para quem mantém a operação funcionando" title="Feito para negócios com turnos e atendimento contínuo." description="Uma ferramenta prática para pequenos negócios, varejo, alimentação, serviços e profissionais de RH ou DP." align="center" />
        <div className="audience-list" aria-label="Segmentos atendidos">
          {audiences.map((item) => <span key={item}><Icon name="check" size={15} />{item}</span>)}
        </div>
        <div className="plans-heading">
          <p className="eyebrow">Modelo comercial previsto</p>
          <h3>Comece explorando. Evolua quando fizer sentido.</h3>
          <p>Os valores abaixo são a proposta de planos do produto e ainda não representam uma assinatura disponível nesta demonstração.</p>
        </div>
        <div className="plans-grid">
          {plans.map((plan) => <article className={`plan-card${plan.featured ? " plan-card--featured" : ""}`} key={plan.name}>
            {plan.featured && <span className="plan-card__badge">Mais recursos</span>}
            <p className="eyebrow">Plano {plan.name}</p>
            <p className="plan-card__description">{plan.description}</p>
            <p className="plan-card__price"><span>R$</span> {plan.price}<small>/mês</small></p>
            <p className="plan-card__annual">ou anual com 20% de desconto</p>
            <ul>{plan.features.map((feature) => <li key={feature}><Icon name="check" size={16} />{feature}</li>)}</ul>
            <a className={`button ${plan.featured ? "button--primary" : "button--outline"}`} href="#simulador">Experimentar simulador <Icon name="arrow-right" size={17} /></a>
          </article>)}
        </div>
        <p className="plans-note">A proposta prevê teste grátis de 7 dias. A demonstração atual não coleta cadastro, não envia dados por WhatsApp e não inicia uma assinatura.</p>
      </div>
    </section>
  );
}

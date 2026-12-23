import Link from "next/link";
import Icon from "@/components/ui/Icon";

const weekDays = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

const tools = [
  {
    href: "/simulador",
    icon: "sliders" as const,
    title: "Simulador 5x2",
    description:
      "Compare 44h, 42h e 40h com cálculo instantâneo de cobertura, encargos didáticos opcionais e salvamento na nuvem local.",
    cta: "Abrir simulador",
  },
  {
    href: "/escalas",
    icon: "calendar" as const,
    title: "Montador de Escalas",
    description:
      "Monte turnos de segunda a domingo, gere sugestões 5x2 automáticas, detecte lacunas e exporte em CSV ou JSON.",
    cta: "Montar escala",
  },
  {
    href: "/modelos",
    icon: "layers" as const,
    title: "Modelos por Setor",
    description:
      "Comece rápido com exemplos para mercados, farmácias, bares/restaurantes, serviços contínuos, MEIs e RH/DP.",
    cta: "Explorar modelos",
  },
  {
    href: "/tributacao",
    icon: "shield" as const,
    title: "Tributação e Encargos 2026",
    description:
      "Compare Simples Nacional, Anexo IV, Lucro Presumido/Real e MEI com mini-relatórios detalhados por imposto, provisão e base legal.",
    cta: "Comparar regimes",
  },
];

const steps = [
  {
    number: "01",
    title: "Simule sua cobertura",
    description: "Informe dias de operação, horário, pessoas simultâneas, equipe atual e salário médio.",
  },
  {
    number: "02",
    title: "Compare 44h, 42h e 40h",
    description: "Veja horas descobertas ou sobrando, pessoas equivalentes e estimativa salarial proporcional.",
  },
  {
    number: "03",
    title: "Gere e valide a escala 5x2",
    description: "Distribua turnos e 2 folgas semanais com alertas automáticos de cobertura por dia.",
  },
  {
    number: "04",
    title: "Compartilhe e decida",
    description: "Salve cenários no painel e exporte sua escala em CSV ou JSON para revisar com RH/DP.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="shell hero__grid">
          <div>
            <div className="hero__eyebrow">
              <span className="status-dot" />
              Plataforma completa para transição 5x2
            </div>
            <h1>
              Planeje sua escala 5x2 com <span>dados claros.</span>
            </h1>
            <p className="hero__description">
              Simule cenários de jornada, monte escalas semanais interativas com validação de folgas,
              explore modelos prontos por segmento e salve tudo no painel da sua equipe.
            </p>
            <div className="hero__actions">
              <Link className="button button--primary" href="/simulador">
                Abrir simulador <Icon name="arrow-right" size={18} />
              </Link>
              <Link className="button button--outline" href="/escalas">
                <Icon name="calendar" size={18} /> Montar escala 5x2
              </Link>
            </div>
            <div className="hero__signals">
              <span><Icon name="check" size={16} /> Simulação gratuita</span>
              <span><Icon name="check" size={16} /> Backend local persistido</span>
              <span><Icon name="check" size={16} /> Exportação CSV e JSON</span>
            </div>
          </div>

          <div className="hero-card" aria-label="Prévia de cobertura semanal 5x2">
            <div className="hero-card__topline">
              <div>
                <p className="eyebrow">Visão executiva</p>
                <h2>Cobertura da semana</h2>
              </div>
              <span className="hero-card__icon">
                <Icon name="calendar" size={20} />
              </span>
            </div>

            <div className="hero-card__metrics">
              <div className="hero-card__metric-box">
                <strong>
                  84<span>h</span>
                </strong>
                <small>horas de operação / semana</small>
              </div>
              <div className="hero-card__metric-box">
                <strong>
                  42<span>h</span>
                </strong>
                <small>meta por pessoa (5x2)</small>
              </div>
            </div>

            <div className="week-strip" aria-hidden="true">
              {weekDays.map((day, idx) => (
                <div
                  key={day}
                  className={`week-strip__day ${idx >= 5 ? "week-strip__day--rest" : ""}`}
                >
                  <span>{day}</span>
                  <i />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="page-section">
        <div className="shell">
          <div className="section-heading section-heading--center">
            <p className="eyebrow">Cada função em sua própria página</p>
            <h2>Uma plataforma organizada para decidir sem achismo</h2>
            <p className="section-heading__description">
              Navegue entre ferramentas dedicadas para analisar números, criar escalas reais e acompanhar sua operação.
            </p>
          </div>

          <div className="grid-4">
            {tools.map((tool) => (
              <Link key={tool.href} href={tool.href} className="feature-card">
                <span className="feature-card__icon">
                  <Icon name={tool.icon} size={22} />
                </span>
                <h3>{tool.title}</h3>
                <p>{tool.description}</p>
                <span className="text-link">
                  {tool.cta} <Icon name="arrow-right" size={16} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="page-section">
        <div className="shell">
          <div className="section-heading">
            <p className="eyebrow">Fluxo recomendado</p>
            <h2>Da primeira simulação à escala pronta para revisão</h2>
          </div>

          <div className="grid-4">
            {steps.map((step) => (
              <article key={step.number} className="panel">
                <span className="badge badge--info">{step.number}</span>
                <h3 style={{ marginTop: 14, marginBottom: 8 }}>{step.title}</h3>
                <p style={{ margin: 0, color: "var(--muted)", fontSize: "0.92rem" }}>
                  {step.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="page-section page-section--compact">
        <div className="shell">
          <div className="panel" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 24 }}>
            <div style={{ maxWidth: 640 }}>
              <p className="eyebrow">Planos comerciais previstos</p>
              <h2 style={{ margin: 0, fontFamily: "var(--font-display)" }}>
                Comece com o Plano Básico por R$ 69,90/mês ou evolua para o Pro
              </h2>
              <p style={{ margin: "10px 0 0", color: "var(--muted)" }}>
                Crie sua conta local para salvar simulações, cadastrar equipes e acompanhar escalas no painel.
              </p>
            </div>
            <div className="action-row">
              <Link href="/cadastro" className="button button--primary">
                Criar conta grátis <Icon name="arrow-right" size={17} />
              </Link>
              <Link href="/planos" className="button button--outline">
                Comparar planos
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

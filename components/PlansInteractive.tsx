"use client";

import { type FormEvent, useState } from "react";
import Icon from "@/components/ui/Icon";

const plans = [
  {
    id: "basico" as const,
    name: "Básico",
    monthlyPrice: 69.9,
    description: "Para organizar a primeira simulação e acompanhar uma operação enxuta.",
    features: [
      "Simulador 44h / 42h / 40h ilimitado",
      "Modelos prontos por segmento",
      "Montador de escalas 5x2 com alertas",
      "Armazenamento de cenários no painel",
    ],
    featured: false,
  },
  {
    id: "pro" as const,
    name: "Pro",
    monthlyPrice: 149.9,
    description: "Para equipes que comparam cenários com frequência e gerenciam múltiplos setores.",
    features: [
      "Tudo do plano Básico",
      "Múltiplas equipes e colaboradores",
      "Exportação CSV e JSON protegida",
      "Gestão de solicitações e atendimento prioritário",
    ],
    featured: true,
  },
];

const comparisonRows = [
  ["Simulador 44h / 42h / 40h", "Sim", "Sim"],
  ["Encargos didáticos opcionais", "Sim", "Sim"],
  ["Modelos por segmento", "Sim", "Sim"],
  ["Montador 5x2 com sugestão automática", "1 equipe", "Ilimitado"],
  ["Exportação CSV e JSON", "Local", "Servidor + Local"],
  ["Painel com histórico persistido", "Sim", "Sim"],
];

function formatBrl(val: number) {
  return new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(val);
}

export default function PlansInteractive() {
  const [billing, setBilling] = useState<"mensal" | "anual">("mensal");
  const [selectedPlan, setSelectedPlan] = useState<"basico" | "pro">("pro");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [teamSize, setTeamSize] = useState("2 a 10 pessoas");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          companyName,
          phone,
          plan: selectedPlan,
          billingCycle: billing,
          teamSize,
          message,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Não foi possível enviar sua solicitação.");
      }
      setStatus({ type: "success", text: data.message });
      setName("");
      setEmail("");
      setCompanyName("");
      setPhone("");
      setMessage("");
    } catch (error) {
      setStatus({
        type: "error",
        text: error instanceof Error ? error.message : "Erro ao registrar solicitação.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="stack-lg">
      <div style={{ display: "flex", justifyContent: "center" }}>
        <div className="billing-toggle" role="group" aria-label="Ciclo de cobrança">
          <button
            type="button"
            className={billing === "mensal" ? "active" : ""}
            onClick={() => setBilling("mensal")}
          >
            Mensal
          </button>
          <button
            type="button"
            className={billing === "anual" ? "active" : ""}
            onClick={() => setBilling("anual")}
          >
            Anual (-20%)
          </button>
        </div>
      </div>

      <div className="grid-2" style={{ maxWidth: 880, marginInline: "auto", width: "100%" }}>
        {plans.map((plan) => {
          const price = billing === "anual" ? plan.monthlyPrice * 0.8 : plan.monthlyPrice;
          return (
            <article
              key={plan.id}
              className={`plan-card ${plan.featured ? "plan-card--featured" : ""}`}
            >
              {plan.featured ? (
                <span className="badge badge--info plan-card__badge">Mais recursos</span>
              ) : null}
              <p className="eyebrow">Plano {plan.name}</p>
              <p style={{ margin: 0, color: "var(--muted)", fontSize: "0.93rem" }}>{plan.description}</p>
              <p className="plan-card__price">
                R$ {formatBrl(price)}
                <small>/mês</small>
              </p>
              <p className="field__hint" style={{ color: "var(--accent-bright)" }}>
                {billing === "anual"
                  ? `Cobrança anual (economia de 20% — R$ ${formatBrl(price * 12)}/ano)`
                  : "ou anual com 20% de desconto"}
              </p>
              <ul>
                {plan.features.map((feat) => (
                  <li key={feat}>
                    <Icon name="check" size={16} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              <a
                href="#contato"
                className={`button button--full ${plan.featured ? "button--primary" : "button--outline"}`}
                onClick={() => setSelectedPlan(plan.id)}
              >
                Solicitar teste grátis de 7 dias
              </a>
            </article>
          );
        })}
      </div>

      <section className="panel">
        <div className="panel__header">
          <h2>Comparativo de recursos</h2>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Recurso</th>
                <th>Básico</th>
                <th>Pro</th>
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map(([label, basic, pro]) => (
                <tr key={label}>
                  <td>{label}</td>
                  <td>{basic}</td>
                  <td><strong>{pro}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" id="contato">
        <div className="panel__header">
          <div>
            <p className="eyebrow">Teste grátis de 7 dias</p>
            <h2>Solicitar ativação ou contato comercial</h2>
            <p className="panel__subtitle">
              Seus dados ficam registrados no banco SQLite local deste ambiente demonstrativo.
            </p>
          </div>
        </div>

        {status ? (
          <div className={`alert alert--${status.type}`} role="status" style={{ marginBottom: 18 }}>
            <Icon name={status.type === "success" ? "check" : "alert"} size={18} />
            <span>{status.text}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="field">
            <label htmlFor="lead-name">Seu nome</label>
            <input id="lead-name" className="input" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="lead-email">E-mail corporativo</label>
            <input id="lead-email" type="email" className="input" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="lead-company">Empresa ou operação</label>
            <input id="lead-company" className="input" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="lead-phone">WhatsApp / telefone (opcional)</label>
            <input id="lead-phone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(84) 99999-0000" />
          </div>
          <div className="field">
            <label htmlFor="lead-plan">Plano de interesse</label>
            <select id="lead-plan" className="select" value={selectedPlan} onChange={(e) => setSelectedPlan(e.target.value as "basico" | "pro")}>
              <option value="basico">Plano Básico</option>
              <option value="pro">Plano Pro</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="lead-size">Tamanho da equipe</label>
            <select id="lead-size" className="select" value={teamSize} onChange={(e) => setTeamSize(e.target.value)}>
              <option>1 a 2 pessoas</option>
              <option>2 a 10 pessoas</option>
              <option>11 a 25 pessoas</option>
              <option>26 a 50 pessoas</option>
              <option>Mais de 50 pessoas</option>
            </select>
          </div>
          <div className="field form-grid--full">
            <label htmlFor="lead-message">Como podemos ajudar?</label>
            <textarea
              id="lead-message"
              className="textarea"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Conte brevemente sobre sua operação e horários..."
            />
          </div>
          <div className="form-grid--full">
            <button type="submit" className="button button--primary" disabled={submitting}>
              {submitting ? "Enviando..." : "Solicitar teste grátis de 7 dias"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

import Link from "next/link";
import Icon from "@/components/ui/Icon";

export const metadata = {
  title: "Como funciona",
  description: "Entenda o passo a passo da transição para 5x2 e a metodologia de cálculo.",
};

const phases = [
  {
    number: "01",
    title: "Diagnóstico no Simulador",
    description:
      "Você informa dias de abertura, horas diárias, pessoas necessárias ao mesmo tempo, equipe atual e salário bruto médio.",
  },
  {
    number: "02",
    title: "Modelagem da escala 5x2",
    description:
      "Leve os números ao Montador de Escalas ou parta de um modelo por setor para distribuir turnos e garantir 2 folgas semanais.",
  },
  {
    number: "03",
    title: "Revisão com RH, DP e contabilidade",
    description:
      "Use alertas de déficit/excesso e exporte em CSV/JSON para validar convenções coletivas, intervalos e encargos reais.",
  },
  {
    number: "04",
    title: "Acompanhamento contínuo",
    description:
      "No painel autenticado, gerencie equipes, atualize simulações e mantenha o histórico de cenários organizados.",
  },
];

export default function ComoFuncionaPage() {
  return (
    <>
      <section className="page-hero">
        <div className="shell">
          <p className="eyebrow">Metodologia transparente</p>
          <h1>Como a STE Escalas apoia sua transição para o 5x2</h1>
          <p className="page-hero__description">
            Um fluxo direto em quatro etapas com fórmulas abertas e avisos claros sobre o que é referência didática.
          </p>
        </div>
      </section>

      <section className="page-section page-section--compact">
        <div className="shell stack-lg">
          <div className="grid-2">
            {phases.map((phase) => (
              <article key={phase.number} className="panel stack-sm">
                <span className="badge badge--info">Etapa {phase.number}</span>
                <h2 style={{ margin: "4px 0" }}>{phase.title}</h2>
                <p style={{ margin: 0, color: "var(--muted)" }}>{phase.description}</p>
              </article>
            ))}
          </div>

          <section className="panel stack-md">
            <div>
              <p className="eyebrow">Fórmulas didáticas</p>
              <h2>Como os cálculos funcionam</h2>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Indicador</th>
                    <th>Fórmula utilizada</th>
                    <th>Observação</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Necessidade semanal</strong></td>
                    <td><code>dias abertos × horas/dia × pessoas simultâneas</code></td>
                    <td>Total de horas que a operação precisa cobrir por semana.</td>
                  </tr>
                  <tr>
                    <td><strong>Capacidade da equipe</strong></td>
                    <td><code>pessoas na equipe × jornada semanal (44h / 42h / 40h)</code></td>
                    <td>Soma teórica das horas contratadas no cenário.</td>
                  </tr>
                  <tr>
                    <td><strong>Diferença (déficit / folga)</strong></td>
                    <td><code>capacidade − necessidade</code></td>
                    <td>Mostra horas descobertas ou margem disponível.</td>
                  </tr>
                  <tr>
                    <td><strong>Divisores de referência</strong></td>
                    <td><code>44h → 220 · 42h → 210 · 40h → 200</code></td>
                    <td>Referências didáticas para valor-hora aproximado.</td>
                  </tr>
                  <tr>
                    <td><strong>Encargos opcionais</strong></td>
                    <td><code>salário proporcional × (1 + percentual / 100)</code></td>
                    <td>Ativável no simulador para estudos comparativos.</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="alert alert--warning">
              <Icon name="alert" size={18} />
              <span>
                Os resultados não substituem cálculo oficial de folha, análise de convenções coletivas,
                adicionais noturnos, DSR ou validação jurídica/trabalhista.
              </span>
            </div>

            <div className="action-row">
              <Link href="/simulador" className="button button--primary">
                Ir para o Simulador <Icon name="arrow-right" size={17} />
              </Link>
              <Link href="/modelos" className="button button--outline">
                Explorar modelos
              </Link>
            </div>
          </section>
        </div>
      </section>
    </>
  );
}

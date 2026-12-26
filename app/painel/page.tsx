import Link from "next/link";
import { redirect } from "next/navigation";
import Icon from "@/components/ui/Icon";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardStats, listSchedules, listSimulations } from "@/lib/repositories";
import { formatHours } from "@/lib/simulator";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Painel",
};

export default async function PainelPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/painel");
  const stats = getDashboardStats(user.id);
  const simulations = listSimulations(user.id).slice(0, 4);
  const schedules = listSchedules(user.id).slice(0, 4);

  return (
    <>
      <section className="panel">
        <div className="panel__header" style={{ marginBottom: 0 }}>
          <div>
            <p className="eyebrow">Visão geral</p>
            <h1 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.8rem" }}>
              Olá, {user.name}
            </h1>
            <p className="panel__subtitle">
              {user.companyName ? `${user.companyName} · ` : ""}Acompanhe suas simulações, equipes e escalas 5x2 em um só lugar.
            </p>
          </div>
          <div className="action-row">
            <Link href="/simulador" className="button button--primary button--small">
              <Icon name="plus" size={15} /> Nova simulação
            </Link>
            <Link href="/escalas" className="button button--outline button--small">
              <Icon name="calendar" size={15} /> Nova escala
            </Link>
          </div>
        </div>
      </section>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Simulações salvas</span>
          <strong>{stats.simulations}</strong>
        </div>
        <div className="kpi-card">
          <span>Equipes ativas</span>
          <strong>{stats.teams}</strong>
        </div>
        <div className="kpi-card">
          <span>Colaboradores</span>
          <strong>{stats.employees}</strong>
        </div>
        <div className="kpi-card">
          <span>Escalas 5x2</span>
          <strong>{stats.schedules}</strong>
        </div>
      </div>

      <div className="grid-2">
        <section className="panel stack-sm">
          <div className="panel__header" style={{ marginBottom: 6 }}>
            <h2>Simulações recentes</h2>
            <Link href="/painel/simulacoes" className="text-link">Ver todas</Link>
          </div>
          {simulations.length === 0 ? (
            <p className="panel__subtitle">Nenhuma simulação salva ainda.</p>
          ) : (
            simulations.map((sim) => (
              <div
                key={sim.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  padding: 12,
                  border: "1px solid var(--line)",
                  borderRadius: "var(--radius-xs)",
                  background: "rgba(6, 24, 44, 0.65)",
                }}
              >
                <div>
                  <strong>{sim.name}</strong>
                  <p className="field__hint">
                    {formatHours(sim.results.requiredWeeklyHours)}h/sem necessárias · {sim.inputs.currentEmployees} pessoas
                  </p>
                </div>
                <Link href={`/simulador?id=${sim.id}`} className="button button--small button--outline">
                  Abrir
                </Link>
              </div>
            ))
          )}
        </section>

        <section className="panel stack-sm">
          <div className="panel__header" style={{ marginBottom: 6 }}>
            <h2>Escalas 5x2 recentes</h2>
            <Link href="/painel/escalas" className="text-link">Ver todas</Link>
          </div>
          {schedules.length === 0 ? (
            <p className="panel__subtitle">Nenhuma escala salva ainda.</p>
          ) : (
            schedules.map((sched) => (
              <div
                key={sched.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  padding: 12,
                  border: "1px solid var(--line)",
                  borderRadius: "var(--radius-xs)",
                  background: "rgba(6, 24, 44, 0.65)",
                }}
              >
                <div>
                  <strong>{sched.name}</strong>
                  <p className="field__hint">
                    {sched.rows.length} pessoa(s) · {sched.analysis.coveragePercent}% cobertura
                  </p>
                </div>
                <div className="action-row">
                  <span className={`badge ${sched.analysis.isBalanced5x2 ? "badge--success" : "badge--warning"}`}>
                    {sched.analysis.isBalanced5x2 ? "Equilibrada" : `${sched.analysis.alerts.length} alerta(s)`}
                  </span>
                  <Link href={`/escalas?id=${sched.id}`} className="button button--small button--outline">
                    Editar
                  </Link>
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </>
  );
}

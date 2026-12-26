"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "@/components/ui/Icon";
import type { SimulationRecord } from "@/lib/repositories";
import { formatCurrency, formatHours } from "@/lib/simulator";

export default function SimulationsManager({ initialSimulations }: { initialSimulations: SimulationRecord[] }) {
  const [items, setItems] = useState(initialSimulations);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function duplicate(sim: SimulationRecord) {
    setBusyId(sim.id);
    setMessage(null);
    try {
      const res = await fetch("/api/simulations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${sim.name} (cópia)`,
          segment: sim.segment,
          notes: sim.notes,
          inputs: sim.inputs,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setItems((prev) => [data.simulation as SimulationRecord, ...prev]);
        setMessage("Cópia criada com sucesso.");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function remove(id: string) {
    setBusyId(id);
    setMessage(null);
    try {
      const res = await fetch(`/api/simulations/${id}`, { method: "DELETE" });
      if (res.ok) {
        setItems((prev) => prev.filter((item) => item.id !== id));
        setMessage("Simulação removida.");
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="panel stack-md">
      <div className="panel__header" style={{ marginBottom: 0 }}>
        <div>
          <p className="eyebrow">Histórico</p>
          <h1 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.6rem" }}>
            Minhas Simulações ({items.length})
          </h1>
        </div>
        <Link href="/simulador" className="button button--primary button--small">
          <Icon name="plus" size={15} /> Nova simulação
        </Link>
      </div>

      {message ? <div className="alert alert--success">{message}</div> : null}

      {items.length === 0 ? (
        <div className="empty-state">
          <h3>Nenhuma simulação salva</h3>
          <p>Use o simulador para criar seu primeiro cenário 5x2.</p>
          <Link href="/simulador" className="button button--primary">Abrir simulador</Link>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Cenário</th>
                <th>Regime / Segmento</th>
                <th>Operação</th>
                <th>Equipe</th>
                <th>Custo est. (equipe)</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((sim) => (
                <tr key={sim.id}>
                  <td><strong>{sim.name}</strong></td>
                  <td>
                    <div>{sim.segment}</div>
                    {sim.results.currentTeamCost ? (
                      <span className="badge badge--info" style={{ marginTop: 4 }}>
                        {sim.results.currentTeamCost.regimeShortName}
                      </span>
                    ) : null}
                  </td>
                  <td>{sim.inputs.openingDays}d × {sim.inputs.openingHoursPerDay}h</td>
                  <td>{sim.inputs.currentEmployees} pessoas</td>
                  <td>
                    <strong>
                      {sim.results.currentTeamCost
                        ? formatCurrency(sim.results.currentTeamCost.totalEmployerMonthly)
                        : `${formatHours(sim.results.requiredWeeklyHours)}h/sem`}
                    </strong>
                  </td>
                  <td>
                    <div className="action-row">
                      <Link href={`/simulador?id=${sim.id}`} className="button button--small button--outline">
                        Abrir
                      </Link>
                      <button
                        type="button"
                        className="button button--small button--ghost"
                        disabled={busyId === sim.id}
                        onClick={() => duplicate(sim)}
                        aria-label={`Duplicar ${sim.name}`}
                      >
                        <Icon name="copy" size={14} />
                      </button>
                      <button
                        type="button"
                        className="button button--small button--danger"
                        disabled={busyId === sim.id}
                        onClick={() => remove(sim.id)}
                        aria-label={`Excluir ${sim.name}`}
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

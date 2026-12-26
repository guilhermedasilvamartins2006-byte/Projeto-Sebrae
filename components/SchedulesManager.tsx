"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "@/components/ui/Icon";
import type { ScheduleRecord } from "@/lib/repositories";

export default function SchedulesManager({ initialSchedules }: { initialSchedules: ScheduleRecord[] }) {
  const [items, setItems] = useState(initialSchedules);
  const [message, setMessage] = useState<string | null>(null);

  async function remove(id: string) {
    const res = await fetch(`/api/schedules/${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((item) => item.id !== id));
      setMessage("Escala excluída.");
    }
  }

  return (
    <section className="panel stack-md">
      <div className="panel__header" style={{ marginBottom: 0 }}>
        <div>
          <p className="eyebrow">Histórico de grades</p>
          <h1 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.6rem" }}>
            Escalas 5x2 salvas ({items.length})
          </h1>
        </div>
        <Link href="/escalas" className="button button--primary button--small">
          <Icon name="plus" size={15} /> Nova escala
        </Link>
      </div>

      {message ? <div className="alert alert--success">{message}</div> : null}

      {items.length === 0 ? (
        <div className="empty-state">
          <h3>Nenhuma escala salva</h3>
          <p>Use o montador 5x2 para gerar e salvar sua primeira grade semanal.</p>
          <Link href="/escalas" className="button button--primary">Montar escala</Link>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Escala</th>
                <th>Pessoas</th>
                <th>Cobertura</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((sched) => (
                <tr key={sched.id}>
                  <td>
                    <strong>{sched.name}</strong>
                    <div className="field__hint">
                      {sched.openingDays}d × {sched.openingHoursPerDay}h · limite {sched.weeklyHourLimit}h/sem
                    </div>
                  </td>
                  <td>{sched.rows.length}</td>
                  <td>{sched.analysis.coveragePercent}%</td>
                  <td>
                    <span className={`badge ${sched.analysis.isBalanced5x2 ? "badge--success" : "badge--warning"}`}>
                      {sched.analysis.isBalanced5x2 ? "Equilibrada" : `${sched.analysis.alerts.length} alerta(s)`}
                    </span>
                  </td>
                  <td>
                    <div className="action-row">
                      <Link href={`/escalas?id=${sched.id}`} className="button button--small button--outline">
                        Editar
                      </Link>
                      <a href={`/api/schedules/${sched.id}/export?format=csv`} className="button button--small button--outline">
                        CSV
                      </a>
                      <a href={`/api/schedules/${sched.id}/export?format=json`} className="button button--small button--ghost">
                        JSON
                      </a>
                      <button type="button" className="button button--small button--danger" onClick={() => remove(sched.id)}>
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

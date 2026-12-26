"use client";

import { type FormEvent, useState } from "react";
import Icon from "@/components/ui/Icon";
import type { EmployeeRecord, TeamRecord } from "@/lib/repositories";
import { formatCurrency } from "@/lib/simulator";
import { SEGMENT_OPTIONS } from "@/lib/validation";

interface TeamsManagerProps {
  initialTeams: TeamRecord[];
  initialEmployees: EmployeeRecord[];
}

export default function TeamsManager({ initialTeams, initialEmployees }: TeamsManagerProps) {
  const [teams, setTeams] = useState(initialTeams);
  const [employees, setEmployees] = useState(initialEmployees);
  const [teamName, setTeamName] = useState("");
  const [teamSegment, setTeamSegment] = useState("lojas-e-mercados");
  const [teamDesc, setTeamDesc] = useState("");

  const [empTeamId, setEmpTeamId] = useState(initialTeams[0]?.id ?? "");
  const [empName, setEmpName] = useState("");
  const [empRole, setEmpRole] = useState("Atendimento");
  const [empLimit, setEmpLimit] = useState(42);
  const [empSalary, setEmpSalary] = useState(1650);

  const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function addTeam(e: FormEvent) {
    e.preventDefault();
    setStatus(null);
    const res = await fetch("/api/teams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: teamName, segment: teamSegment, description: teamDesc }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatus({ type: "error", text: data.error ?? "Erro ao criar equipe." });
      return;
    }
    const created = data.team as TeamRecord;
    setTeams((prev) => [created, ...prev]);
    if (!empTeamId) setEmpTeamId(created.id);
    setTeamName("");
    setTeamDesc("");
    setStatus({ type: "success", text: `Equipe "${created.name}" criada.` });
  }

  async function removeTeam(id: string) {
    const res = await fetch(`/api/teams/${id}`, { method: "DELETE" });
    if (res.ok) {
      setTeams((prev) => prev.filter((item) => item.id !== id));
      setEmployees((prev) => prev.filter((item) => item.teamId !== id));
      setStatus({ type: "success", text: "Equipe removida." });
    }
  }

  async function addEmployee(e: FormEvent) {
    e.preventDefault();
    setStatus(null);
    const res = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        teamId: empTeamId,
        name: empName,
        role: empRole,
        weeklyHourLimit: empLimit,
        monthlySalary: empSalary,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatus({ type: "error", text: data.error ?? "Erro ao cadastrar colaborador." });
      return;
    }
    const created = data.employee as EmployeeRecord;
    setEmployees((prev) => [...prev, created]);
    setTeams((prev) =>
      prev.map((team) =>
        team.id === created.teamId ? { ...team, employeeCount: team.employeeCount + 1 } : team,
      ),
    );
    setEmpName("");
    setStatus({ type: "success", text: `Colaborador "${created.name}" adicionado.` });
  }

  async function removeEmployee(emp: EmployeeRecord) {
    const res = await fetch(`/api/employees/${emp.id}`, { method: "DELETE" });
    if (res.ok) {
      setEmployees((prev) => prev.filter((item) => item.id !== emp.id));
      setTeams((prev) =>
        prev.map((team) =>
          team.id === emp.teamId ? { ...team, employeeCount: Math.max(0, team.employeeCount - 1) } : team,
        ),
      );
      setStatus({ type: "success", text: "Colaborador removido." });
    }
  }

  return (
    <div className="stack-lg">
      {status ? (
        <div className={`alert alert--${status.type}`} role="status">
          <Icon name={status.type === "success" ? "check" : "alert"} size={18} />
          <span>{status.text}</span>
        </div>
      ) : null}

      <div className="grid-2">
        <section className="panel stack-md">
          <h2>Nova equipe</h2>
          <form onSubmit={addTeam} className="stack-sm">
            <div className="field">
              <label htmlFor="team-name">Nome da equipe</label>
              <input id="team-name" className="input" required value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="Ex.: Cozinha Noite" />
            </div>
            <div className="field">
              <label htmlFor="team-segment">Segmento</label>
              <select id="team-segment" className="select" value={teamSegment} onChange={(e) => setTeamSegment(e.target.value)}>
                {SEGMENT_OPTIONS.map((item) => (
                  <option key={item.slug} value={item.slug}>{item.label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="team-desc">Descrição (opcional)</label>
              <input id="team-desc" className="input" value={teamDesc} onChange={(e) => setTeamDesc(e.target.value)} placeholder="Objetivo ou setor da equipe" />
            </div>
            <button type="submit" className="button button--primary button--small">
              <Icon name="plus" size={15} /> Criar equipe
            </button>
          </form>
        </section>

        <section className="panel stack-md">
          <h2>Novo colaborador</h2>
          <form onSubmit={addEmployee} className="stack-sm">
            <div className="field">
              <label htmlFor="emp-team">Equipe</label>
              <select id="emp-team" className="select" required value={empTeamId} onChange={(e) => setEmpTeamId(e.target.value)}>
                <option value="">Selecione...</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="emp-name">Nome</label>
                <input id="emp-name" className="input" required value={empName} onChange={(e) => setEmpName(e.target.value)} placeholder="Nome completo" />
              </div>
              <div className="field">
                <label htmlFor="emp-role">Cargo</label>
                <input id="emp-role" className="input" value={empRole} onChange={(e) => setEmpRole(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="emp-limit">Limite semanal (h)</label>
                <input id="emp-limit" type="number" min={10} max={44} className="input" value={empLimit} onChange={(e) => setEmpLimit(Number(e.target.value))} />
              </div>
              <div className="field">
                <label htmlFor="emp-salary">Salário bruto (R$)</label>
                <input id="emp-salary" type="number" min={0} step={0.01} className="input" value={empSalary} onChange={(e) => setEmpSalary(Number(e.target.value))} />
              </div>
            </div>
            <button type="submit" className="button button--primary button--small" disabled={teams.length === 0}>
              <Icon name="plus" size={15} /> Adicionar colaborador
            </button>
          </form>
        </section>
      </div>

      <section className="panel stack-sm">
        <h2>Equipes cadastradas ({teams.length})</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Equipe</th>
                <th>Segmento</th>
                <th>Pessoas</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {teams.map((team) => (
                <tr key={team.id}>
                  <td>
                    <strong>{team.name}</strong>
                    {team.description ? <div className="field__hint">{team.description}</div> : null}
                  </td>
                  <td>{team.segment}</td>
                  <td><span className="badge badge--info">{team.employeeCount} pessoa(s)</span></td>
                  <td>
                    <button type="button" className="button button--small button--danger" onClick={() => removeTeam(team.id)}>
                      <Icon name="trash" size={14} /> Excluir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel stack-sm">
        <h2>Colaboradores ({employees.length})</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Equipe</th>
                <th>Cargo</th>
                <th>Limite</th>
                <th>Salário ref.</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp.id}>
                  <td><strong>{emp.name}</strong></td>
                  <td>{emp.teamName}</td>
                  <td>{emp.role}</td>
                  <td>{emp.weeklyHourLimit}h/sem</td>
                  <td>{formatCurrency(emp.monthlySalary)}</td>
                  <td>
                    <button type="button" className="button button--small button--danger" onClick={() => removeEmployee(emp)}>
                      <Icon name="trash" size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

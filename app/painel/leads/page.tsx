import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { listLeads } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Solicitações / Leads",
};

export default async function PainelLeadsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/painel/leads");
  if (user.role !== "admin") {
    return (
      <section className="panel">
        <h1>Acesso restrito</h1>
        <p className="panel__subtitle">
          A lista de solicitações comerciais está disponível apenas para contas administradoras.
        </p>
      </section>
    );
  }

  const leads = listLeads();

  return (
    <section className="panel stack-md">
      <div className="panel__header" style={{ marginBottom: 0 }}>
        <div>
          <p className="eyebrow">Administração</p>
          <h1 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.6rem" }}>
            Solicitações de Teste / Leads ({leads.length})
          </h1>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Contato</th>
              <th>Empresa</th>
              <th>Plano</th>
              <th>Equipe</th>
              <th>Mensagem</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.id}>
                <td>
                  <strong>{lead.name}</strong>
                  <div className="field__hint">{lead.email}</div>
                  {lead.phone ? <div className="field__hint">{lead.phone}</div> : null}
                </td>
                <td>{lead.companyName}</td>
                <td>
                  <span className="badge badge--info">
                    {lead.plan === "pro" ? "Pro" : "Básico"} · {lead.billingCycle}
                  </span>
                </td>
                <td>{lead.teamSize}</td>
                <td style={{ maxWidth: 260 }}>{lead.message || "—"}</td>
                <td><span className="badge badge--success">{lead.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

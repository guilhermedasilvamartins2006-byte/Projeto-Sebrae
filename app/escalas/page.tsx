import ScheduleBuilder from "@/components/ScheduleBuilder";
import { getCurrentUser } from "@/lib/auth";
import { getSchedule, getTemplateBySlug, listEmployees, listTeams } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Montador de Escalas 5x2",
  description: "Monte turnos, gere sugestões 5x2 automáticas, valide folgas e exporte CSV/JSON.",
};

export default async function EscalasPage(props: {
  searchParams: Promise<{
    id?: string;
    template?: string;
    name?: string;
    segment?: string;
    openingDays?: string;
    openingHoursPerDay?: string;
    requiredPeoplePerDay?: string;
    employees?: string;
    weeklyHourLimit?: string;
  }>;
}) {
  const params = await props.searchParams;
  const user = await getCurrentUser();
  const initialTemplate = params.template ? getTemplateBySlug(params.template) : null;
  const initialSchedule = user && params.id ? getSchedule(user.id, params.id) : null;
  const initialTeams = user ? listTeams(user.id) : [];
  const initialEmployees = user ? listEmployees(user.id) : [];

  return (
    <>
      <section className="page-hero">
        <div className="shell">
          <p className="eyebrow">Montador interativo</p>
          <h1>Construa e valide sua escala semanal 5x2</h1>
          <p className="page-hero__description">
            Edite turnos por colaborador, gere uma distribuição inicial automática, acompanhe alertas de cobertura e exporte em CSV ou JSON.
          </p>
        </div>
      </section>
      <section className="page-section page-section--compact">
        <div className="shell">
          <ScheduleBuilder
            initialUser={user ? { id: user.id, name: user.name } : null}
            initialSchedule={initialSchedule}
            initialTemplate={initialTemplate}
            initialTeams={initialTeams}
            initialEmployees={initialEmployees}
            initialQuery={{
              name: params.name,
              segment: params.segment,
              openingDays: params.openingDays ? Number(params.openingDays) : undefined,
              openingHoursPerDay: params.openingHoursPerDay ? Number(params.openingHoursPerDay) : undefined,
              requiredPeoplePerDay: params.requiredPeoplePerDay ? Number(params.requiredPeoplePerDay) : undefined,
              employees: params.employees ? Number(params.employees) : undefined,
              weeklyHourLimit: params.weeklyHourLimit ? Number(params.weeklyHourLimit) : undefined,
            }}
          />
        </div>
      </section>
    </>
  );
}

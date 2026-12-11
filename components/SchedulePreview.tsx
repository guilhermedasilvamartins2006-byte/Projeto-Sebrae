import Icon from "@/components/ui/Icon";
import ScheduleBoard from "@/components/schedule/ScheduleBoard";
import { sampleSchedule, scheduleDays } from "@/components/schedule/scheduleData";

export default function SchedulePreview() {
  return (
    <section className="schedule-section" aria-labelledby="schedule-section-title">
      <div className="shell schedule-section__content">
        <div className="schedule-section__copy">
          <p className="eyebrow">Uma semana, muitas possibilidades</p>
          <h2 id="schedule-section-title">Organize os horários com a rotina da equipe à vista.</h2>
          <p>
            Esta prévia mostra como uma escala semanal pode ser organizada por trabalhador. Os
            horários são fictícios e servem apenas para ilustrar a visualização.
          </p>
          <div className="schedule-note">
            <span aria-hidden="true"><Icon name="calendar" size={18} /></span>
            <p>
              Uma escala real depende das regras aplicáveis à empresa e da análise de um profissional.
            </p>
          </div>
        </div>

        <ScheduleBoard days={scheduleDays} workers={sampleSchedule} />
      </div>
    </section>
  );
}

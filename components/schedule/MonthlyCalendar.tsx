import type { ScheduleWorker } from "./types";

const weekdays = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];

interface MonthlyCalendarProps {
  monthLabel: string;
  worker: ScheduleWorker;
  weeks: Array<Array<Date | null>>;
  isWorking: (date: Date) => boolean;
  getShiftLabel: (date: Date) => string;
  onToggle: (date: Date) => void;
}

export default function MonthlyCalendar({
  monthLabel,
  worker,
  weeks,
  isWorking,
  getShiftLabel,
  onToggle,
}: MonthlyCalendarProps) {
  return (
    <div
      className="schedule-calendar-scroll"
      role="region"
      aria-label={`Calendário de ${monthLabel} para ${worker.name}. Deslize horizontalmente para consultar os dias.`}
      tabIndex={0}
    >
      <table className="schedule-calendar">
        <caption className="visually-hidden">
          Agenda mensal de {worker.name} para {monthLabel}. Ative uma data para alternar entre turno e folga.
        </caption>
        <thead>
          <tr>
            {weekdays.map((day) => <th scope="col" key={day}>{day}</th>)}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, weekIndex) => (
            <tr key={`week-${weekIndex}`}>
              {week.map((date, dayIndex) => {
                if (!date) {
                  return <td className="schedule-calendar__empty" aria-hidden="true" key={`empty-${weekIndex}-${dayIndex}`} />;
                }

                const working = isWorking(date);
                const shiftLabel = getShiftLabel(date);
                const fullDate = new Intl.DateTimeFormat("pt-BR", {
                  dateStyle: "full",
                  timeZone: "UTC",
                }).format(date);

                return (
                  <td key={date.toISOString()}>
                    <button
                      className={`schedule-day ${working ? "schedule-day--work" : "schedule-day--rest"}`}
                      type="button"
                      aria-pressed={working}
                      aria-label={`${worker.name}, ${fullDate}: ${working ? `turno ${shiftLabel}; ative para marcar folga` : `folga; ative para marcar turno ${shiftLabel}`}`}
                      onClick={() => onToggle(date)}
                    >
                      <span className="schedule-day__number">{date.getUTCDate()}</span>
                      <span className="schedule-day__status">{working ? "Trabalha" : "Folga"}</span>
                      {working ? <span className="schedule-day__shift">{shiftLabel}</span> : null}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

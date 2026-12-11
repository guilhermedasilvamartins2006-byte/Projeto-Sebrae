import ScheduleCell from "./ScheduleCell";
import type { ScheduleDay, ScheduleWorker } from "./types";

interface ScheduleTableProps {
  days: readonly ScheduleDay[];
  workers: readonly ScheduleWorker[];
}

export default function ScheduleTable({ days, workers }: ScheduleTableProps) {
  return (
    <div
      className="schedule-table-scroll"
      role="region"
      aria-label="Tabela da escala semanal. Deslize horizontalmente para consultar todos os dias."
      tabIndex={0}
    >
      <table className="schedule-table">
        <caption className="visually-hidden">
          Horários demonstrativos de cada trabalhador, de segunda-feira a domingo.
        </caption>
        <thead>
          <tr>
            <th scope="col">Trabalhador</th>
            {days.map((day) => (
              <th scope="col" key={day.key}>{day.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {workers.map((worker) => (
            <tr key={worker.id}>
              <th scope="row">{worker.name}</th>
              {days.map((day) => (
                <ScheduleCell entry={worker.schedule[day.key]} key={`${worker.id}-${day.key}`} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

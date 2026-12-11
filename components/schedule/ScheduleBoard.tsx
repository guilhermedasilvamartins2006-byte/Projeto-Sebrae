import ScheduleTable from "./ScheduleTable";
import type { ScheduleDay, ScheduleWorker } from "./types";

interface ScheduleBoardProps {
  days: readonly ScheduleDay[];
  workers: readonly ScheduleWorker[];
}

export default function ScheduleBoard({ days, workers }: ScheduleBoardProps) {
  return (
    <div className="schedule-board">
      <div className="schedule-board__header">
        <div>
          <p className="schedule-board__kicker">DADOS ILUSTRATIVOS</p>
          <h3>Escala semanal</h3>
        </div>
        <span className="schedule-board__period">Segunda a domingo</span>
      </div>

      <ScheduleTable days={days} workers={workers} />

      <ul className="schedule-board__legend" aria-label="Legenda da escala">
        <li>
          <span className="schedule-legend__swatch schedule-legend__swatch--shift" aria-hidden="true" />
          Turno de trabalho
        </li>
        <li>
          <span className="schedule-legend__swatch schedule-legend__swatch--rest" aria-hidden="true" />
          Folga
        </li>
      </ul>
    </div>
  );
}

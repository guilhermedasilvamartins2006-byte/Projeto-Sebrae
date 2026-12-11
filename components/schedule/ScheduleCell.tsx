import type { ScheduleEntry } from "./types";

interface ScheduleCellProps {
  entry: ScheduleEntry;
}

export default function ScheduleCell({ entry }: ScheduleCellProps) {
  const isRest = entry.kind === "rest";

  return (
    <td>
      <span className={`schedule-entry ${isRest ? "schedule-entry--rest" : "schedule-entry--shift"}`}>
        {!isRest ? <span className="visually-hidden">Turno de trabalho: </span> : null}
        {entry.label}
      </span>
    </td>
  );
}
